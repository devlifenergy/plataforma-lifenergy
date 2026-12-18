/* Regressão: a rota A3 deve aceitar UUIDs completos, nunca códigos públicos. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
function routeRegex(path){
 const source=fs.readFileSync(path,'utf8');
 const match=source.match(/^\s*const UUID\s*=\s*(\/[^\n]+\/i)\s*;\s*$/m);
 assert(match, 'Rota sem validador UUID explícito');
 const literal=match[1];
 assert(literal.endsWith('/i') && literal.startsWith('/'),'Regex malformada');
 return new RegExp(literal.slice(1,-2),'i');
}
const paths=[
 'app/api/reports/lifenergy-a3/[responseId]/route.ts',
 'app/api/reports/lifenergy-v2/[responseId]/route.ts'
];
const valid=[
 '7b76901d-1234-4567-8abc-123456789012',
 '01234567-89ab-cdef-0123-456789abcdef'
];
const invalid=[
 '7b76901d-1234-4567-123456789012', // Erro anterior: UUID de quatro blocos
 'LFE-DB37DAEABE',                    // Código público não equivale ao responseId
 '7b76901d-1234-4567-8abc-12345678901',
 '7b76901d-1234-4567-8abc-123456789012/',
 '7b76901d-1234-4567-8abc-12345678901g',
 ''
];
for(const path of paths){
 const regex=routeRegex(path);
 for(const id of valid)assert(regex.test(id),path+' rejeitou UUID válido');
 for(const id of invalid)assert(!regex.test(id),path+' aceitou identificador inválido');
}
console.log('UUID contract OK: endpoints V2/A3 aceitam UUIDs completos e recusam formatos inválidos.');
