# Postgres como fila de jobs, sem Redis

Auditoria em massa, Classificação em lote e sincronização diária das Versões das tabelas rodam em segundo plano numa fila guardada no próprio Postgres, consumida por um processo worker separado da API. O volume esperado é baixo e o VPS é único: um Redis seria mais um serviço para operar, monitorar e fazer backup sem ganho real. Revisar se a fila passar a disputar o banco com as requisições da API.
