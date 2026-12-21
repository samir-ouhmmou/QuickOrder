<#
.SYNOPSIS
    Vérifie qu'une sauvegarde PostgreSQL se restaure correctement dans une base temporaire.
.EXAMPLE
    .\scripts\verify-restore.ps1 -DumpFile backups\quickorder_20261219_120000.dump
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$DumpFile,
    [string]$Container = "quikorder-db",
    [string]$User = "quikorder",
    [string]$TempDb = "quickorder_restore_check"
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path $DumpFile)) {
    throw "Fichier de sauvegarde introuvable : $DumpFile"
}

Write-Host "Copie de $DumpFile dans $Container..."
docker cp $DumpFile "${Container}:/tmp/quickorder_restore.dump"

try {
    docker exec $Container psql -U $User -d postgres -c "DROP DATABASE IF EXISTS $TempDb;"
    docker exec $Container psql -U $User -d postgres -c "CREATE DATABASE $TempDb;"
    docker exec $Container pg_restore -U $User -d $TempDb --no-owner --exit-on-error /tmp/quickorder_restore.dump

    Write-Host "Vérification du nombre de lignes principales :"
    docker exec $Container psql -U $User -d $TempDb -c "SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS row_count FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
    Write-Host "Restauration vérifiée avec succès."
}
finally {
    docker exec $Container psql -U $User -d postgres -c "DROP DATABASE IF EXISTS $TempDb;" | Out-Null
    docker exec $Container rm -f /tmp/quickorder_restore.dump | Out-Null
}
