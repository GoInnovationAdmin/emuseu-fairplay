-- Atualizar display_order para que IDs maiores (mais recentes) tenham valores maiores
-- Isso fará com que conteúdos mais recentes apareçam primeiro quando ordenados por display_order DESC

-- Primeiro, vamos definir uma ordem baseada no ID (mais alto = mais recente)
-- Multiplicamos por 1000 para dar espaço para reordenações manuais
UPDATE content SET display_order = (
    SELECT COUNT(*) * 1000 
    FROM content c2 
    WHERE c2.id <= content.id
);
