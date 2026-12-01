// Old names some browsers still give for a zone, Chrome among them, and the names Postgres knows them by. Without this,
// nobody whose computer is set to one could register
export const currentZoneNames = new Map([
    ["Africa/Asmera", "Africa/Asmara"],
    ["America/Buenos_Aires", "America/Argentina/Buenos_Aires"],
    ["America/Catamarca", "America/Argentina/Catamarca"],
    ["America/Cordoba", "America/Argentina/Cordoba"],
    ["America/Godthab", "America/Nuuk"],
    ["America/Indianapolis", "America/Indiana/Indianapolis"],
    ["America/Jujuy", "America/Argentina/Jujuy"],
    ["America/Louisville", "America/Kentucky/Louisville"],
    ["America/Mendoza", "America/Argentina/Mendoza"],
    ["Asia/Calcutta", "Asia/Kolkata"],
    ["Asia/Katmandu", "Asia/Kathmandu"],
    ["Asia/Rangoon", "Asia/Yangon"],
    ["Asia/Saigon", "Asia/Ho_Chi_Minh"],
    ["Atlantic/Faeroe", "Atlantic/Faroe"],
    ["Europe/Kiev", "Europe/Kyiv"],
    ["Pacific/Enderbury", "Pacific/Kanton"],
    ["Pacific/Ponape", "Pacific/Pohnpei"],
    ["Pacific/Truk", "Pacific/Chuuk"],
]);

export function currentZoneName(zone: string): string {
    return currentZoneNames.get(zone) ?? zone;
}
