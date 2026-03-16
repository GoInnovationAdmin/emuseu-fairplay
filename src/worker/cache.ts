/**
 * Sistema de cache usando R2 com TTL de 30 minutos
 * - Leituras sempre tentam usar o cache primeiro
 * - Escritas atualizam o banco e invalidam o cache
 * - Cache expira após 30 minutos e é regenerado na próxima leitura
 */

export interface CacheMetadata {
	timestamp: number
	ttl: number // em segundos
}

// Tipo para ExecutionContext do Cloudflare Workers
interface WorkerExecutionContext {
	waitUntil(promise: Promise<unknown>): void
}

const CACHE_TTL = 1800 // 30 minutos em segundos
const CACHE_STALE_TTL = 86400 // 24 horas - tempo máximo para servir stale
const CACHE_PREFIX = 'cache/'

export class CacheManager {
	constructor(private r2: R2Bucket) {}

	/**
	 * Gera a chave do cache para uma tabela/query
	 */
	private getCacheKey(table: string, params?: Record<string, any>): string {
		if (!params || Object.keys(params).length === 0) {
			return `${CACHE_PREFIX}${table}.json`
		}
		const paramStr = Object.entries(params)
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([k, v]) => `${k}=${v}`)
			.join('&')
		return `${CACHE_PREFIX}${table}_${paramStr}.json`
	}

	/**
	 * Verifica se o cache está válido (não expirou)
	 */
	private isCacheValid(metadata: CacheMetadata): boolean {
		const now = Date.now()
		const age = (now - metadata.timestamp) / 1000 // idade em segundos
		return age < metadata.ttl
	}

	/**
	 * Lê do cache se válido, caso contrário retorna null
	 */
	async get<T>(table: string, params?: Record<string, any>): Promise<T | null> {
		try {
			const key = this.getCacheKey(table, params)
			console.log(`[Cache] GET key: ${key}`)
			const object = await this.r2.get(key)
			
			if (!object) {
				console.log(`[Cache] MISS: ${key}`)
				return null
			}

			const data = await object.json() as { metadata: CacheMetadata; data: T }
			
			if (!this.isCacheValid(data.metadata)) {
				// Cache expirado, deletar
				console.log(`[Cache] EXPIRED: ${key}`)
				await this.r2.delete(key)
				return null
			}

			console.log(`[Cache] HIT: ${key}`)
			return data.data
		} catch (error) {
			console.error('Cache read error:', error)
			return null
		}
	}

	/**
	 * Escreve no cache com TTL
	 */
	async set<T>(table: string, data: T, params?: Record<string, any>): Promise<void> {
		try {
			const key = this.getCacheKey(table, params)
			const cacheData = {
				metadata: {
					timestamp: Date.now(),
					ttl: CACHE_TTL,
				},
				data,
			}

			await this.r2.put(key, JSON.stringify(cacheData), {
				httpMetadata: {
					contentType: 'application/json',
				},
			})
		} catch (error) {
			console.error('Cache write error:', error)
			// Não falhar se o cache não funcionar
		}
	}

	/**
	 * Invalida o cache de uma tabela
	 */
	async invalidate(table: string, params?: Record<string, any>): Promise<void> {
		try {
			const key = this.getCacheKey(table, params)
			await this.r2.delete(key)
		} catch (error) {
			console.error('Cache invalidate error:', error)
		}
	}

	/**
	 * Invalida todos os caches de uma tabela (com ou sem params)
	 */
	async invalidateAll(table: string): Promise<void> {
		try {
			const prefix = `${CACHE_PREFIX}${table}`
			const list = await this.r2.list({ prefix })
			
			const deletePromises = list.objects.map(obj => this.r2.delete(obj.key))
			await Promise.all(deletePromises)
		} catch (error) {
			console.error('Cache invalidate all error:', error)
		}
	}

	/**
	 * Helper: Tenta ler do cache, se não existir ou expirou, executa a query e atualiza o cache
	 */
	async getOrFetch<T>(
		table: string,
		fetchFn: () => Promise<T>,
		params?: Record<string, any>
	): Promise<T> {
		// Tentar ler do cache
		const cached = await this.get<T>(table, params)
		if (cached !== null) {
			return cached
		}

		// Cache miss ou expirado, buscar do banco
		const data = await fetchFn()
		
		// Atualizar cache
		await this.set(table, data, params)
		
		return data
	}

	/**
	 * Stale-While-Revalidate: Retorna cache expirado imediatamente e atualiza em background
	 * - Se cache válido: retorna imediatamente
	 * - Se cache stale (expirado mas dentro do STALE_TTL): retorna stale + revalida em background
	 * - Se sem cache ou muito antigo: busca do banco
	 */
	async getOrFetchSWR<T>(
		table: string,
		fetchFn: () => Promise<T>,
		params?: Record<string, any>,
		ctx?: WorkerExecutionContext
	): Promise<T> {
		try {
			const key = this.getCacheKey(table, params)
			const object = await this.r2.get(key)
			
			if (object) {
				const data = await object.json() as { metadata: CacheMetadata; data: T }
				const now = Date.now()
				const age = (now - data.metadata.timestamp) / 1000
				
				// Cache válido - retorna direto
				if (age < data.metadata.ttl) {
					console.log(`[Cache SWR] FRESH: ${key}`)
					return data.data
				}
				
				// Cache stale mas ainda utilizável - retorna e revalida em background
				if (age < CACHE_STALE_TTL) {
					console.log(`[Cache SWR] STALE (${Math.round(age)}s old): ${key} - revalidating in background`)
					
					// Revalidar em background usando waitUntil se disponível
					const revalidate = async () => {
						try {
							const freshData = await fetchFn()
							await this.set(table, freshData, params)
							console.log(`[Cache SWR] REVALIDATED: ${key}`)
						} catch (error) {
							console.error(`[Cache SWR] Revalidation failed: ${key}`, error)
						}
					}
					
					if (ctx) {
						ctx.waitUntil(revalidate())
					} else {
						// Sem ctx, revalidar de forma fire-and-forget
						revalidate()
					}
					
					return data.data
				}
				
				// Cache muito antigo - deletar e buscar fresh
				console.log(`[Cache SWR] TOO OLD (${Math.round(age)}s): ${key}`)
				await this.r2.delete(key)
			}
		} catch (error) {
			console.error('[Cache SWR] Read error:', error)
		}
		
		// Cache miss ou erro - buscar do banco
		console.log(`[Cache SWR] MISS: fetching fresh data`)
		const data = await fetchFn()
		await this.set(table, data, params)
		return data
	}
}
