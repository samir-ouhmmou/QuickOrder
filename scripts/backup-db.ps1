<#
.SYNOPSIS
    Sauvegarde la base PostgreSQL QuickOrder (Docker Compose).
.EXAMPLE
    .\scripts\backup-db.ps1
#>
param(
    [string]$Container = "quikorder-db",
    [string]$Database = "quikorder",
    [string]$User = "quikorder",
    [string]$OutputDir = "backups"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$dumpFile = Join-Path $OutputDir "quickorder_$timestamp.dump"

Write-Host "Sauvegarde de $Database depuis le conteneur $Container vers $dumpFile..."
docker exec $Container pg_dump -U $User -d $Database -F c -f /tmp/quickorder_backup.dump
docker cp "${Container}:/tmp/quickorder_backup.dump" $dumpFile
docker exec $Container rm -f /tmp/quickorder_backup.dump

if ((Get-Item $dumpFile).Length -le 0) {
    throw "La sauvegarde générée est vide : $dumpFile"
}

Write-Host "Sauvegarde terminée : $dumpFile"
