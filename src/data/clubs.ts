import type { ClubDef, KitPattern } from '../engine/types';

function c(
  id: string,
  name: string,
  shortName: string,
  country: string,
  leagueId: string,
  reputation: number,
  stadium: string,
  primary: string,
  secondary: string,
  pattern: KitPattern = 'solid',
  extra?: Partial<ClubDef>,
): ClubDef {
  return {
    id,
    name,
    shortName,
    country,
    leagueId,
    reputation,
    wageBudgetTier: reputation >= 85 ? 1 : reputation >= 68 ? 2 : 3,
    stadium,
    colors: { primary, secondary, pattern },
    ...extra,
  };
}

export const CLUBS: ClubDef[] = [
  // =========================================================================
  // 1. PREMIER LEAGUE (ENG_1) — 20 clubs (Verified 2026-27)
  // =========================================================================
  c('arsenal', 'Arsenal', 'ARS', 'ENG', 'ENG_1', 93, 'Emirates Stadium', '#EF0107', '#FFFFFF', 'solid'),
  c('aston-villa', 'Aston Villa', 'AVL', 'ENG', 'ENG_1', 84, 'Villa Park', '#670E36', '#95BFE5', 'solid'),
  c('bournemouth', 'AFC Bournemouth', 'BOU', 'ENG', 'ENG_1', 76, 'Dean Court', '#DA291C', '#111111', 'stripes'),
  c('brentford', 'Brentford', 'BRE', 'ENG', 'ENG_1', 77, 'Brentford Community Stadium', '#E30613', '#FFFFFF', 'stripes'),
  c('brighton', 'Brighton & Hove Albion', 'BHA', 'ENG', 'ENG_1', 82, 'American Express Stadium', '#0057B8', '#FFFFFF', 'stripes'),
  c('chelsea', 'Chelsea', 'CHE', 'ENG', 'ENG_1', 88, 'Stamford Bridge', '#034694', '#FFFFFF', 'solid'),
  c('coventry', 'Coventry City', 'COV', 'ENG', 'ENG_1', 71, 'Coventry Building Society Arena', '#6CABDD', '#FFFFFF', 'solid'),
  c('crystal-palace', 'Crystal Palace', 'CRY', 'ENG', 'ENG_1', 76, 'Selhurst Park', '#1B458F', '#C4122E', 'stripes'),
  c('everton', 'Everton', 'EVE', 'ENG', 'ENG_1', 77, 'Hill Dickinson Stadium', '#003399', '#FFFFFF', 'solid'),
  c('fulham', 'Fulham', 'FUL', 'ENG', 'ENG_1', 75, 'Craven Cottage', '#FFFFFF', '#111111', 'solid'),
  c('hull-city', 'Hull City', 'HUL', 'ENG', 'ENG_1', 72, 'MKM Stadium', '#F5A12D', '#111111', 'stripes'),
  c('ipswich', 'Ipswich Town', 'IPS', 'ENG', 'ENG_1', 71, 'Portman Road', '#0044A9', '#FFFFFF', 'solid'),
  c('leeds', 'Leeds United', 'LEE', 'ENG', 'ENG_1', 79, 'Elland Road', '#FFFFFF', '#1D428A', 'solid'),
  c('liverpool', 'Liverpool', 'LIV', 'ENG', 'ENG_1', 93, 'Anfield', '#C8102E', '#FFFFFF', 'solid'),
  c('man-city', 'Manchester City', 'MCI', 'ENG', 'ENG_1', 94, 'City of Manchester Stadium', '#6CABDD', '#1C2C5B', 'solid'),
  c('man-utd', 'Manchester United', 'MUN', 'ENG', 'ENG_1', 86, 'Old Trafford', '#DA291C', '#111111', 'solid'),
  c('newcastle', 'Newcastle United', 'NEW', 'ENG', 'ENG_1', 83, "St James' Park", '#111111', '#FFFFFF', 'stripes'),
  c('nottm-forest', 'Nottingham Forest', 'NFO', 'ENG', 'ENG_1', 77, 'City Ground', '#DD0000', '#FFFFFF', 'solid'),
  c('sunderland', 'Sunderland', 'SUN', 'ENG', 'ENG_1', 74, 'Stadium of Light', '#EB172B', '#FFFFFF', 'stripes'),
  c('tottenham', 'Tottenham Hotspur', 'TOT', 'ENG', 'ENG_1', 85, 'Tottenham Hotspur Stadium', '#FFFFFF', '#132257', 'solid'),

  // =========================================================================
  // 2. LA LIGA (ESP_1) — 20 clubs (Verified 2026-27)
  // =========================================================================
  c('alaves', 'Alavés', 'ALA', 'ESP', 'ESP_1', 74, 'Mendizorrotza', '#0055A4', '#FFFFFF', 'stripes'),
  c('athletic-bilbao', 'Athletic Bilbao', 'ATH', 'ESP', 'ESP_1', 84, 'San Mamés', '#EE2523', '#FFFFFF', 'stripes'),
  c('atletico-madrid', 'Atlético Madrid', 'ATM', 'ESP', 'ESP_1', 90, 'Riyadh Air Metropolitano', '#CB3524', '#FFFFFF', 'stripes'),
  c('barcelona', 'Barcelona', 'BAR', 'ESP', 'ESP_1', 95, 'Spotify Camp Nou', '#004D98', '#A50044', 'stripes'),
  c('celta-vigo', 'Celta Vigo', 'CEL', 'ESP', 'ESP_1', 75, 'Balaídos', '#8AC3EE', '#FFFFFF', 'solid'),
  c('deportivo', 'Deportivo La Coruña', 'DEP', 'ESP', 'ESP_1', 72, 'Riazor', '#0056A3', '#FFFFFF', 'stripes'),
  c('elche', 'Elche', 'ELC', 'ESP', 'ESP_1', 69, 'Martínez Valero', '#FFFFFF', '#00843D', 'sash'),
  c('espanyol', 'Espanyol', 'ESP', 'ESP', 'ESP_1', 74, 'Cornellà-El Prat', '#007FC8', '#FFFFFF', 'stripes'),
  c('getafe', 'Getafe', 'GET', 'ESP', 'ESP_1', 72, 'Coliseum', '#005999', '#FFFFFF', 'solid'),
  c('levante', 'Levante', 'LEV', 'ESP', 'ESP_1', 71, 'Ciutat de València', '#004B8D', '#B61D22', 'stripes'),
  c('malaga', 'Málaga', 'MAL', 'ESP', 'ESP_1', 68, 'La Rosaleda', '#6CAEE0', '#FFFFFF', 'stripes'),
  c('osasuna', 'Osasuna', 'OSA', 'ESP', 'ESP_1', 75, 'El Sadar', '#D91A21', '#0A2240', 'solid'),
  c('racing-santander', 'Racing Santander', 'RAC', 'ESP', 'ESP_1', 71, 'El Sardinero', '#00843D', '#FFFFFF', 'solid'),
  c('rayo-vallecano', 'Rayo Vallecano', 'RAY', 'ESP', 'ESP_1', 74, 'Vallecas', '#FFFFFF', '#E51B23', 'sash'),
  c('real-betis', 'Real Betis', 'BET', 'ESP', 'ESP_1', 82, 'La Cartuja', '#00954C', '#FFFFFF', 'stripes'),
  c('real-madrid', 'Real Madrid', 'RMA', 'ESP', 'ESP_1', 96, 'Bernabéu', '#FFFFFF', '#FEBE10', 'solid'),
  c('real-sociedad', 'Real Sociedad', 'RSO', 'ESP', 'ESP_1', 81, 'Reale Arena', '#0067B1', '#FFFFFF', 'stripes'),
  c('sevilla', 'Sevilla', 'SEV', 'ESP', 'ESP_1', 81, 'Ramón Sánchez-Pizjuán', '#FFFFFF', '#D6001C', 'solid'),
  c('valencia', 'Valencia', 'VAL', 'ESP', 'ESP_1', 77, 'Mestalla', '#FFFFFF', '#111111', 'solid'),
  c('villarreal', 'Villarreal', 'VIL', 'ESP', 'ESP_1', 82, 'Estadio de la Cerámica', '#FFE600', '#005187', 'solid'),

  // =========================================================================
  // 3. SERIE A (ITA_1) — 20 clubs (Verified 2026-27)
  // =========================================================================
  c('atalanta', 'Atalanta', 'ATA', 'ITA', 'ITA_1', 83, 'New Balance Arena', '#1E71B8', '#111111', 'stripes'),
  c('bologna', 'Bologna', 'BOL', 'ITA', 'ITA_1', 79, "Renato Dall'Ara", '#1A2F48', '#A21C26', 'stripes'),
  c('cagliari', 'Cagliari', 'CAG', 'ITA', 'ITA_1', 71, 'Unipol Domus', '#002350', '#B3001E', 'halves'),
  c('como', 'Como', 'COM', 'ITA', 'ITA_1', 79, 'Giuseppe Sinigaglia', '#005CA9', '#FFFFFF', 'solid'),
  c('fiorentina', 'Fiorentina', 'FIO', 'ITA', 'ITA_1', 79, 'Artemio Franchi', '#5E2E85', '#FFFFFF', 'solid'),
  c('frosinone', 'Frosinone', 'FRO', 'ITA', 'ITA_1', 73, 'Benito Stirpe', '#FFD100', '#004A99', 'solid'),
  c('genoa', 'Genoa', 'GEN', 'ITA', 'ITA_1', 73, 'Luigi Ferraris', '#B01E28', '#002A5C', 'halves'),
  c('inter', 'Inter Milan', 'INT', 'ITA', 'ITA_1', 92, 'Giuseppe Meazza', '#0068A8', '#111111', 'stripes'),
  c('juventus', 'Juventus', 'JUV', 'ITA', 'ITA_1', 88, 'Allianz Stadium', '#111111', '#FFFFFF', 'stripes'),
  c('lazio', 'Lazio', 'LAZ', 'ITA', 'ITA_1', 85, 'Stadio Olimpico', '#87D8F7', '#FFFFFF', 'solid'),
  c('lecce', 'Lecce', 'LEC', 'ITA', 'ITA_1', 69, 'Via del Mare', '#F8D400', '#D4001A', 'stripes'),
  c('ac-milan', 'AC Milan', 'MIL', 'ITA', 'ITA_1', 90, 'San Siro', '#FB090B', '#111111', 'stripes'),
  c('monza', 'Monza', 'MON', 'ITA', 'ITA_1', 73, 'Brianteo', '#E2001A', '#FFFFFF', 'solid'),
  c('napoli', 'Napoli', 'NAP', 'ITA', 'ITA_1', 85, 'Diego Armando Maradona', '#12A0D7', '#FFFFFF', 'solid'),
  c('parma', 'Parma', 'PAR', 'ITA', 'ITA_1', 70, 'Ennio Tardini', '#FFFFFF', '#0047AB', 'solid'),
  c('roma', 'AS Roma', 'ROM', 'ITA', 'ITA_1', 87, 'Stadio Olimpico', '#8E1F2F', '#F0BC42', 'solid'),
  c('sassuolo', 'Sassuolo', 'SAS', 'ITA', 'ITA_1', 72, 'Mapei Stadium', '#00A752', '#111111', 'stripes'),
  c('torino', 'Torino', 'TOR', 'ITA', 'ITA_1', 75, 'Olimpico Grande Torino', '#8A1E03', '#FFFFFF', 'solid'),
  c('udinese', 'Udinese', 'UDI', 'ITA', 'ITA_1', 72, 'Bluenergy Stadium', '#111111', '#FFFFFF', 'stripes'),
  c('venezia', 'Venezia', 'VEN', 'ITA', 'ITA_1', 68, 'Pier Luigi Penzo', '#111111', '#F26F21', 'hoops'),

  // =========================================================================
  // 4. BUNDESLIGA (GER_1) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('augsburg', 'FC Augsburg', 'FCA', 'GER', 'GER_1', 72, 'WWK Arena', '#BA3733', '#FFFFFF', 'solid'),
  c('union-berlin', 'Union Berlin', 'FCU', 'GER', 'GER_1', 74, 'Alte Försterei', '#EB1923', '#FFFFFF', 'solid'),
  c('werder-bremen', 'Werder Bremen', 'SVW', 'GER', 'GER_1', 74, 'Weserstadion', '#1D9053', '#FFFFFF', 'solid'),
  c('dortmund', 'Borussia Dortmund', 'BVB', 'GER', 'GER_1', 89, 'Signal Iduna Park', '#FDE100', '#111111', 'solid'),
  c('elversberg', 'SV Elversberg', 'ELV', 'GER', 'GER_1', 67, 'Ursapharm-Arena', '#111111', '#FFFFFF', 'solid'),
  c('frankfurt', 'Eintracht Frankfurt', 'SGE', 'GER', 'GER_1', 82, 'Deutsche Bank Park', '#E1000F', '#111111', 'stripes'),
  c('freiburg', 'SC Freiburg', 'SCF', 'GER', 'GER_1', 78, 'Europa-Park Stadion', '#E2001A', '#111111', 'solid'),
  c('gladbach', 'Borussia Mönchengladbach', 'BMG', 'GER', 'GER_1', 76, 'Borussia-Park', '#FFFFFF', '#000000', 'solid'),
  c('hamburger-sv', 'Hamburger SV', 'HSV', 'GER', 'GER_1', 74, 'Volksparkstadion', '#005B9E', '#FFFFFF', 'solid'),
  c('hoffenheim', 'TSG Hoffenheim', 'TSG', 'GER', 'GER_1', 76, 'PreZero Arena', '#1961B5', '#FFFFFF', 'solid'),
  c('koln', '1. FC Köln', 'KOE', 'GER', 'GER_1', 73, 'RheinEnergieStadion', '#ED1C24', '#FFFFFF', 'solid'),
  c('rb-leipzig', 'RB Leipzig', 'RBL', 'GER', 'GER_1', 85, 'Red Bull Arena', '#FFFFFF', '#DD0741', 'solid'),
  c('leverkusen', 'Bayer Leverkusen', 'B04', 'GER', 'GER_1', 87, 'BayArena', '#E32221', '#111111', 'solid'),
  c('mainz', 'Mainz 05', 'M05', 'GER', 'GER_1', 75, 'Mewa Arena', '#C3141E', '#FFFFFF', 'solid'),
  c('bayern', 'Bayern Munich', 'FCB', 'GER', 'GER_1', 94, 'Allianz Arena', '#DC052D', '#FFFFFF', 'solid'),
  c('paderborn', 'SC Paderborn', 'SCP', 'GER', 'GER_1', 68, 'Home Deluxe Arena', '#005CA9', '#111111', 'stripes'),
  c('schalke', 'Schalke 04', 'S04', 'GER', 'GER_1', 74, 'Veltins-Arena', '#004D9D', '#FFFFFF', 'solid'),
  c('stuttgart', 'VfB Stuttgart', 'VFB', 'GER', 'GER_1', 83, 'MHPArena', '#FFFFFF', '#E32219', 'hoops'),

  // =========================================================================
  // 5. LIGUE 1 (FRA_1) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('angers', 'Angers', 'ANG', 'FRA', 'FRA_1', 67, 'Stade Raymond Kopa', '#111111', '#FFFFFF', 'stripes'),
  c('auxerre', 'Auxerre', 'AUX', 'FRA', 'FRA_1', 70, 'Stade Abbé Deschamps', '#FFFFFF', '#0055A4', 'solid'),
  c('brest', 'Brest', 'BRE', 'FRA', 'FRA_1', 75, 'Stade Francis-Le Blé', '#E30613', '#FFFFFF', 'solid'),
  c('le-havre', 'Le Havre', 'LEH', 'FRA', 'FRA_1', 67, 'Stade Océane', '#86BFE8', '#002F6C', 'halves'),
  c('le-mans', 'Le Mans', 'LMA', 'FRA', 'FRA_1', 66, 'Stade Marie-Marvingt', '#E30613', '#FFD100', 'solid'),
  c('lens', 'Lens', 'RCL', 'FRA', 'FRA_1', 77, 'Bollaert-Delelis', '#FFD100', '#E30613', 'stripes'),
  c('lille', 'Lille', 'LIL', 'FRA', 'FRA_1', 80, 'Pierre-Mauroy', '#E01E13', '#222F5B', 'solid'),
  c('lorient', 'Lorient', 'LOR', 'FRA', 'FRA_1', 72, 'Stade du Moustoir', '#F47920', '#111111', 'solid'),
  c('lyon', 'Lyon', 'OL', 'FRA', 'FRA_1', 81, 'Groupama Stadium', '#FFFFFF', '#004B9B', 'solid'),
  c('marseille', 'Marseille', 'OM', 'FRA', 'FRA_1', 83, 'Vélodrome', '#FFFFFF', '#2FAEE0', 'solid'),
  c('monaco', 'Monaco', 'ASM', 'FRA', 'FRA_1', 82, 'Stade Louis II', '#E61E2A', '#FFFFFF', 'sash'),
  c('nice', 'Nice', 'OGC', 'FRA', 'FRA_1', 77, 'Allianz Riviera', '#D61E2B', '#111111', 'stripes'),
  c('paris-fc', 'Paris FC', 'PFC', 'FRA', 'FRA_1', 77, 'Stade Jean-Bouin', '#1A2D5A', '#5AA9E6', 'solid'),
  c('psg', 'Paris Saint-Germain', 'PSG', 'FRA', 'FRA_1', 93, 'Parc des Princes', '#004170', '#DA291C', 'solid'),
  c('rennes', 'Rennes', 'REN', 'FRA', 'FRA_1', 78, 'Roazhon Park', '#E30613', '#111111', 'solid'),
  c('strasbourg', 'Strasbourg', 'STR', 'FRA', 'FRA_1', 74, 'Stade de la Meinau', '#009EE0', '#FFFFFF', 'solid'),
  c('toulouse', 'Toulouse', 'TFC', 'FRA', 'FRA_1', 73, 'Stadium de Toulouse', '#3C2F74', '#FFFFFF', 'solid'),
  c('troyes', 'Troyes', 'TRO', 'FRA', 'FRA_1', 68, "Stade de l'Aube", '#0055A4', '#FFFFFF', 'solid'),

  // =========================================================================
  // 6. CHAMPIONSHIP (ENG_2) — 24 clubs (Verified 2026-27)
  // =========================================================================
  c('birmingham', 'Birmingham City', 'BIR', 'ENG', 'ENG_2', 66, "St Andrew's", '#004B9B', '#FFFFFF', 'solid'),
  c('blackburn', 'Blackburn Rovers', 'BLB', 'ENG', 'ENG_2', 64, 'Ewood Park', '#0054A6', '#FFFFFF', 'halves'),
  c('bolton', 'Bolton Wanderers', 'BOL', 'ENG', 'ENG_2', 62, 'Toughsheet Community Stadium', '#FFFFFF', '#1D2951', 'solid'),
  c('bristol-city', 'Bristol City', 'BRI', 'ENG', 'ENG_2', 62, 'Ashton Gate', '#E21836', '#FFFFFF', 'solid'),
  c('burnley', 'Burnley', 'BUR', 'ENG', 'ENG_2', 67, 'Turf Moor', '#6C1D45', '#99D6EA', 'solid'),
  c('cardiff', 'Cardiff City', 'CAR', 'ENG', 'ENG_2', 62, 'Cardiff City Stadium', '#0070B5', '#FFFFFF', 'solid'),
  c('charlton', 'Charlton Athletic', 'CHA', 'ENG', 'ENG_2', 60, 'The Valley', '#D4021D', '#FFFFFF', 'solid'),
  c('derby', 'Derby County', 'DER', 'ENG', 'ENG_2', 63, 'Pride Park', '#FFFFFF', '#111111', 'solid'),
  c('lincoln', 'Lincoln City', 'LIN', 'ENG', 'ENG_2', 57, 'Sincil Bank', '#E21836', '#FFFFFF', 'stripes'),
  c('middlesbrough', 'Middlesbrough', 'MID', 'ENG', 'ENG_2', 69, 'Riverside Stadium', '#E21B22', '#FFFFFF', 'solid'),
  c('millwall', 'Millwall', 'MIL', 'ENG', 'ENG_2', 63, 'The Den', '#001D5E', '#FFFFFF', 'solid'),
  c('norwich', 'Norwich City', 'NOR', 'ENG', 'ENG_2', 67, 'Carrow Road', '#FFF200', '#00A650', 'solid'),
  c('portsmouth', 'Portsmouth', 'POR', 'ENG', 'ENG_2', 62, 'Fratton Park', '#001489', '#FFFFFF', 'solid'),
  c('preston', 'Preston North End', 'PNE', 'ENG', 'ENG_2', 62, 'Deepdale', '#FFFFFF', '#003087', 'solid'),
  c('qpr', 'Queens Park Rangers', 'QPR', 'ENG', 'ENG_2', 63, 'Loftus Road', '#1D5BA4', '#FFFFFF', 'hoops'),
  c('sheffield-utd', 'Sheffield United', 'SHU', 'ENG', 'ENG_2', 68, 'Bramall Lane', '#EE2737', '#FFFFFF', 'stripes'),
  c('southampton', 'Southampton', 'SOU', 'ENG', 'ENG_2', 69, "St Mary's Stadium", '#D71920', '#FFFFFF', 'stripes'),
  c('stoke', 'Stoke City', 'STO', 'ENG', 'ENG_2', 66, 'bet365 Stadium', '#E03A3E', '#FFFFFF', 'stripes'),
  c('swansea', 'Swansea City', 'SWA', 'ENG', 'ENG_2', 65, 'Swansea.com Stadium', '#FFFFFF', '#111111', 'solid'),
  c('watford', 'Watford', 'WAT', 'ENG', 'ENG_2', 64, 'Vicarage Road', '#FBEE23', '#ED2127', 'solid'),
  c('west-brom', 'West Bromwich Albion', 'WBA', 'ENG', 'ENG_2', 68, 'The Hawthorns', '#122F67', '#FFFFFF', 'stripes'),
  c('west-ham', 'West Ham United', 'WHU', 'ENG', 'ENG_2', 71, 'London Stadium', '#7A263A', '#1BB1E7', 'solid'),
  c('wolves', 'Wolverhampton Wanderers', 'WOL', 'ENG', 'ENG_2', 71, 'Molineux Stadium', '#FDB913', '#231F20', 'solid'),
  c('wrexham', 'Wrexham', 'WXM', 'ENG', 'ENG_2', 64, 'Racecourse Ground', '#E4002B', '#FFFFFF', 'solid'),

  // =========================================================================
  // 7. SEGUNDA DIVISIÓN (ESP_2) — 22 clubs (Verified 2026-27)
  // =========================================================================
  c('albacete', 'Albacete', 'ALB', 'ESP', 'ESP_2', 58, 'Carlos Belmonte', '#FFFFFF', '#8B1E2D', 'solid'),
  c('almeria', 'Almería', 'ALM', 'ESP', 'ESP_2', 66, 'UD Almería Stadium', '#EE2737', '#FFFFFF', 'stripes'),
  c('andorra', 'FC Andorra', 'AND', 'ESP', 'ESP_2', 57, 'Nou Estadi Encamp', '#0033A0', '#FEDD00', 'solid'),
  c('burgos', 'Burgos', 'BUR', 'ESP', 'ESP_2', 61, 'El Plantío', '#FFFFFF', '#111111', 'solid'),
  c('cadiz', 'Cádiz', 'CAD', 'ESP', 'ESP_2', 62, 'Nuevo Mirandilla', '#FFDF00', '#004B9B', 'solid'),
  c('castellon', 'Castellón', 'CAS', 'ESP', 'ESP_2', 64, 'Castàlia', '#111111', '#FFFFFF', 'stripes'),
  c('celta-fortuna', 'Celta Fortuna', 'CF', 'ESP', 'ESP_2', 54, 'Balaídos', '#8AC3EE', '#FFFFFF', 'solid', { isReserveTeam: true }),
  c('ceuta', 'AD Ceuta', 'CEU', 'ESP', 'ESP_2', 52, 'Alfonso Murube', '#FFFFFF', '#111111', 'solid'),
  c('cordoba', 'Córdoba', 'COR', 'ESP', 'ESP_2', 60, 'Nuevo Arcángel', '#00843D', '#FFFFFF', 'stripes'),
  c('eibar', 'Eibar', 'EIB', 'ESP', 'ESP_2', 63, 'Ipurua', '#8A1538', '#004B9B', 'stripes'),
  c('eldense', 'Eldense', 'ELD', 'ESP', 'ESP_2', 57, 'Pepico Amat', '#003882', '#C8102E', 'stripes'),
  c('girona', 'Girona', 'GIR', 'ESP', 'ESP_2', 67, 'Montilivi', '#CD2534', '#FFFFFF', 'stripes'),
  c('granada', 'Granada', 'GRA', 'ESP', 'ESP_2', 64, 'Nuevo Los Cármenes', '#E30613', '#FFFFFF', 'hoops'),
  c('las-palmas', 'Las Palmas', 'LPA', 'ESP', 'ESP_2', 63, 'Estadio Gran Canaria', '#FFD100', '#0055A4', 'solid'),
  c('leganes', 'Leganés', 'LEG', 'ESP', 'ESP_2', 61, 'Butarque', '#0055A4', '#FFFFFF', 'stripes'),
  c('mallorca', 'Mallorca', 'MLL', 'ESP', 'ESP_2', 66, 'Son Moix', '#E20613', '#111111', 'solid'),
  c('oviedo', 'Real Oviedo', 'OVI', 'ESP', 'ESP_2', 63, 'Carlos Tartiere', '#0055A4', '#FFFFFF', 'solid'),
  c('real-sociedad-b', 'Real Sociedad B', 'RSB', 'ESP', 'ESP_2', 55, 'Zubieta', '#0067B1', '#FFFFFF', 'stripes', { isReserveTeam: true }),
  c('sabadell', 'Sabadell', 'SAB', 'ESP', 'ESP_2', 57, 'Nova Creu Alta', '#0067B1', '#FFFFFF', 'halves'),
  c('sporting-gijon', 'Sporting Gijón', 'SPO', 'ESP', 'ESP_2', 62, 'El Molinón', '#E30613', '#FFFFFF', 'stripes'),
  c('tenerife', 'Tenerife', 'TEN', 'ESP', 'ESP_2', 60, 'Heliodoro Rodríguez López', '#FFFFFF', '#0055A4', 'solid'),
  c('valladolid', 'Real Valladolid', 'VAL2', 'ESP', 'ESP_2', 63, 'José Zorrilla', '#6F2A91', '#FFFFFF', 'stripes'),

  // =========================================================================
  // 8. SERIE B (ITA_2) — 20 clubs (Verified 2026-27)
  // =========================================================================
  c('arezzo', 'Arezzo', 'ARE', 'ITA', 'ITA_2', 55, 'Città di Arezzo', '#7A1F2B', '#FFFFFF', 'solid'),
  c('ascoli', 'Ascoli', 'ASC', 'ITA', 'ITA_2', 57, 'Del Duca', '#111111', '#FFFFFF', 'stripes'),
  c('avellino', 'Avellino', 'AVE', 'ITA', 'ITA_2', 59, 'Partenio-Adriano Lombardi', '#007A33', '#FFFFFF', 'solid'),
  c('benevento', 'Benevento', 'BEN', 'ITA', 'ITA_2', 59, 'Ciro Vigorito', '#FFCC00', '#D0112B', 'stripes'),
  c('carrarese', 'Carrarese', 'CAR', 'ITA', 'ITA_2', 56, 'Stadio dei Marmi', '#0055A4', '#FFD100', 'solid'),
  c('catanzaro', 'Catanzaro', 'CTZ', 'ITA', 'ITA_2', 58, 'Nicola Ceravolo', '#FFD100', '#C8102E', 'stripes'),
  c('cesena', 'Cesena', 'CES', 'ITA', 'ITA_2', 59, 'Dino Manuzzi', '#FFFFFF', '#111111', 'solid'),
  c('cremonese', 'Cremonese', 'CRE', 'ITA', 'ITA_2', 64, 'Giovanni Zini', '#8C9296', '#C8102E', 'stripes'),
  c('empoli', 'Empoli', 'EMP', 'ITA', 'ITA_2', 63, 'Carlo Castellani', '#005CA9', '#FFFFFF', 'solid'),
  c('hellas-verona', 'Hellas Verona', 'VER', 'ITA', 'ITA_2', 65, 'Marcantonio Bentegodi', '#002D72', '#FFCD00', 'solid'),
  c('juve-stabia', 'Juve Stabia', 'JST', 'ITA', 'ITA_2', 56, 'Romeo Menti', '#FFCD00', '#002D72', 'stripes'),
  c('mantova', 'Mantova', 'MAN', 'ITA', 'ITA_2', 58, 'Danilo Martelli', '#FFFFFF', '#D0112B', 'sash'),
  c('modena', 'Modena', 'MOD', 'ITA', 'ITA_2', 63, 'Alberto Braglia', '#FFD100', '#003DA5', 'solid'),
  c('padova', 'Padova', 'PAD', 'ITA', 'ITA_2', 57, 'Euganeo', '#FFFFFF', '#C8102E', 'solid'),
  c('palermo', 'Palermo', 'PAL', 'ITA', 'ITA_2', 66, 'Renzo Barbera', '#F49AC2', '#111111', 'solid'),
  c('pisa', 'Pisa', 'PIS', 'ITA', 'ITA_2', 63, 'Arena Garibaldi', '#003DA5', '#111111', 'stripes'),
  c('sampdoria', 'Sampdoria', 'SAM', 'ITA', 'ITA_2', 64, 'Luigi Ferraris', '#0055A4', '#FFFFFF', 'hoops'),
  c('sudtirol', 'Südtirol', 'SUD', 'ITA', 'ITA_2', 58, 'Marco Druso', '#FFFFFF', '#C8102E', 'solid'),
  c('vicenza', 'Vicenza', 'VIC', 'ITA', 'ITA_2', 56, 'Romeo Menti Vicenza', '#D0112B', '#FFFFFF', 'stripes'),
  c('virtus-entella', 'Virtus Entella', 'ENT', 'ITA', 'ITA_2', 54, 'Comunale Chiavari', '#6CAEE0', '#FFFFFF', 'solid'),

  // =========================================================================
  // 9. 2. BUNDESLIGA (GER_2) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('hertha-bsc', 'Hertha BSC', 'BSC', 'GER', 'GER_2', 66, 'Olympiastadion', '#005CA9', '#FFFFFF', 'stripes'),
  c('bielefeld', 'Arminia Bielefeld', 'DSC', 'GER', 'GER_2', 58, 'SchücoArena', '#004E9E', '#111111', 'solid'),
  c('bochum', 'VfL Bochum', 'BOC', 'GER', 'GER_2', 64, 'Ruhrstadion', '#005CA9', '#FFFFFF', 'solid'),
  c('braunschweig', 'Eintracht Braunschweig', 'EBS', 'GER', 'GER_2', 58, 'Eintracht-Stadion', '#FFD100', '#004B9B', 'stripes'),
  c('cottbus', 'Energie Cottbus', 'FCE', 'GER', 'GER_2', 55, 'LEAG Energie Stadion', '#E30613', '#FFFFFF', 'solid'),
  c('darmstadt', 'Darmstadt 98', 'D98', 'GER', 'GER_2', 62, 'Böllenfalltor', '#004E9E', '#FFFFFF', 'solid'),
  c('dresden', 'Dynamo Dresden', 'SGD', 'GER', 'GER_2', 60, 'Rudolf-Harbig-Stadion', '#FFD100', '#111111', 'solid'),
  c('greuther-furth', 'Greuther Fürth', 'SGF', 'GER', 'GER_2', 61, 'Sportpark Ronhof', '#009E49', '#FFFFFF', 'solid'),
  c('hannover', 'Hannover 96', 'H96', 'GER', 'GER_2', 64, 'Heinz von Heiden Arena', '#008B45', '#111111', 'solid'),
  c('heidenheim', '1. FC Heidenheim', 'FCH', 'GER', 'GER_2', 66, 'Voith-Arena', '#E2001A', '#003882', 'solid'),
  c('kaiserslautern', '1. FC Kaiserslautern', 'FCK', 'GER', 'GER_2', 64, 'Fritz-Walter-Stadion', '#B5121B', '#FFFFFF', 'solid'),
  c('karlsruhe', 'Karlsruher SC', 'KSC', 'GER', 'GER_2', 62, 'BBBank Wildpark', '#004E9E', '#FFFFFF', 'solid'),
  c('holstein-kiel', 'Holstein Kiel', 'KSV', 'GER', 'GER_2', 63, 'Holstein-Stadion', '#0055A4', '#E30613', 'solid'),
  c('magdeburg', '1. FC Magdeburg', 'FCM', 'GER', 'GER_2', 60, 'Avnet Arena', '#0055A4', '#FFFFFF', 'stripes'),
  c('nurnberg', '1. FC Nürnberg', 'FCN', 'GER', 'GER_2', 62, 'Max-Morlock-Stadion', '#8B1A2B', '#111111', 'solid'),
  c('osnabruck', 'VfL Osnabrück', 'OSN', 'GER', 'GER_2', 56, 'Bremer Brücke', '#5E3B8A', '#FFFFFF', 'solid'),
  c('st-pauli', 'FC St. Pauli', 'STP', 'GER', 'GER_2', 65, 'Millerntor-Stadion', '#624839', '#FFFFFF', 'solid'),
  c('wolfsburg', 'VfL Wolfsburg', 'WOB', 'GER', 'GER_2', 68, 'Volkswagen Arena', '#65B32E', '#FFFFFF', 'solid'),

  // =========================================================================
  // 10. LIGUE 2 (FRA_2) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('annecy', 'Annecy', 'ANN', 'FRA', 'FRA_2', 57, 'Parc des Sports', '#E30613', '#FFFFFF', 'solid'),
  c('boulogne', 'Boulogne', 'BOU', 'FRA', 'FRA_2', 55, 'Stade de la Libération', '#E30613', '#111111', 'stripes'),
  c('clermont', 'Clermont', 'CLE', 'FRA', 'FRA_2', 58, 'Gabriel-Montpied', '#A6192E', '#002F6C', 'solid'),
  c('dijon', 'Dijon', 'DIJ', 'FRA', 'FRA_2', 56, 'Gaston Gérard', '#E30613', '#FFFFFF', 'solid'),
  c('dunkerque', 'Dunkerque', 'DUN', 'FRA', 'FRA_2', 58, 'Marcel-Tribut', '#6CAEE0', '#FFFFFF', 'solid'),
  c('grenoble', 'Grenoble', 'GRE', 'FRA', 'FRA_2', 57, 'Stade des Alpes', '#0055A4', '#FFFFFF', 'solid'),
  c('guingamp', 'Guingamp', 'GUI', 'FRA', 'FRA_2', 59, 'Roudourou', '#E30613', '#111111', 'solid'),
  c('laval', 'Laval', 'LAV', 'FRA', 'FRA_2', 56, 'Francis Le Basser', '#F36E21', '#111111', 'solid'),
  c('metz', 'Metz', 'MET', 'FRA', 'FRA_2', 63, 'Saint-Symphorien', '#80152D', '#FFFFFF', 'solid'),
  c('montpellier', 'Montpellier', 'MTP', 'FRA', 'FRA_2', 64, 'La Mosson', '#003B71', '#F36E21', 'solid'),
  c('nancy', 'Nancy', 'NCY', 'FRA', 'FRA_2', 59, 'Marcel-Picot', '#FFFFFF', '#E30613', 'stripes'),
  c('nantes', 'Nantes', 'FCN2', 'FRA', 'FRA_2', 64, 'La Beaujoire', '#FFDD00', '#009639', 'solid'),
  c('pau', 'Pau', 'PAU', 'FRA', 'FRA_2', 56, 'Nouste Camp', '#FFD100', '#004B9B', 'solid'),
  c('red-star', 'Red Star', 'RED', 'FRA', 'FRA_2', 58, 'Stade Bauer', '#00843D', '#FFFFFF', 'solid'),
  c('reims', 'Reims', 'REI', 'FRA', 'FRA_2', 64, 'Auguste-Delaune', '#E30613', '#FFFFFF', 'solid'),
  c('rodez', 'Rodez', 'ROD', 'FRA', 'FRA_2', 56, 'Paul-Lignon', '#E30613', '#FFD100', 'solid'),
  c('saint-etienne', 'Saint-Étienne', 'STE', 'FRA', 'FRA_2', 65, 'Geoffroy-Guichard', '#00954C', '#FFFFFF', 'solid'),
  c('sochaux', 'Sochaux', 'SOC', 'FRA', 'FRA_2', 56, 'Auguste-Bonal', '#FFD100', '#003DA5', 'solid'),

  // =========================================================================
  // 11. EREDIVISIE (NED_1) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('ado-den-haag', 'ADO Den Haag', 'ADO', 'NED', 'NED_1', 64, 'Werktalent Stadion', '#009639', '#FFDD00', 'stripes'),
  c('ajax', 'Ajax', 'AJA', 'NED', 'NED_1', 83, 'Johan Cruyff Arena', '#FFFFFF', '#D2122E', 'stripes'),
  c('az-alkmaar', 'AZ Alkmaar', 'AZ', 'NED', 'NED_1', 76, 'AFAS Stadion', '#D71920', '#FFFFFF', 'solid'),
  c('cambuur', 'SC Cambuur', 'CAM', 'NED', 'NED_1', 64, 'Kooi Stadion', '#FFDD00', '#003DA5', 'solid'),
  c('excelsior', 'Excelsior', 'EXC', 'NED', 'NED_1', 63, 'Van Donge & De Roo Stadion', '#111111', '#D71920', 'solid'),
  c('feyenoord', 'Feyenoord', 'FEY', 'NED', 'NED_1', 81, 'De Kuip', '#E30613', '#FFFFFF', 'halves'),
  c('fortuna-sittard', 'Fortuna Sittard', 'FOR', 'NED', 'NED_1', 65, 'Fortuna Sittard Stadion', '#FFDD00', '#00843D', 'solid'),
  c('go-ahead-eagles', 'Go Ahead Eagles', 'GAE', 'NED', 'NED_1', 67, 'De Adelaarshorst', '#E30613', '#FFD100', 'stripes'),
  c('groningen', 'FC Groningen', 'GRO', 'NED', 'NED_1', 68, 'Euroborg', '#009639', '#FFFFFF', 'stripes'),
  c('heerenveen', 'SC Heerenveen', 'HEE', 'NED', 'NED_1', 71, 'Abe Lenstra Stadion', '#005CA9', '#FFFFFF', 'stripes'),
  c('nec', 'NEC Nijmegen', 'NEC', 'NED', 'NED_1', 70, 'Goffertstadion', '#E30613', '#00843D', 'halves'),
  c('pec-zwolle', 'PEC Zwolle', 'PEC', 'NED', 'NED_1', 64, 'MAC³PARK stadion', '#005CA9', '#FFFFFF', 'hoops'),
  c('psv', 'PSV Eindhoven', 'PSV', 'NED', 'NED_1', 84, 'Philips Stadion', '#E30613', '#FFFFFF', 'stripes'),
  c('sparta-rotterdam', 'Sparta Rotterdam', 'SPA', 'NED', 'NED_1', 66, 'Het Kasteel', '#D71920', '#FFFFFF', 'stripes'),
  c('telstar', 'Telstar', 'TEL', 'NED', 'NED_1', 60, 'BUKO Stadion', '#FFFFFF', '#003DA5', 'solid'),
  c('twente', 'FC Twente', 'TWE', 'NED', 'NED_1', 76, 'De Grolsch Veste', '#D71920', '#FFFFFF', 'solid'),
  c('utrecht', 'FC Utrecht', 'UTR', 'NED', 'NED_1', 72, 'Galgenwaard', '#E30613', '#FFFFFF', 'sash'),
  c('willem-ii', 'Willem II', 'WIL', 'NED', 'NED_1', 63, 'Koning Willem II Stadion', '#E30613', '#005CA9', 'stripes'),

  // =========================================================================
  // 12. PRIMEIRA LIGA (POR_1) — 18 clubs (Verified 2026-27)
  // =========================================================================
  c('academico-viseu', 'Académico de Viseu', 'AVF', 'POR', 'POR_1', 63, 'Estádio do Fontelo', '#111111', '#FFFFFF', 'solid'),
  c('alverca', 'Alverca', 'ALV', 'POR', 'POR_1', 64, 'Complexo Desportivo FC Alverca', '#003DA5', '#E30613', 'stripes'),
  c('arouca', 'Arouca', 'FCA', 'POR', 'POR_1', 66, 'Municipal de Arouca', '#FFDD00', '#003DA5', 'solid'),
  c('benfica', 'Benfica', 'SLB', 'POR', 'POR_1', 85, 'Estádio da Luz', '#E30613', '#FFFFFF', 'solid'),
  c('braga', 'Braga', 'SCB', 'POR', 'POR_1', 77, 'Municipal de Braga', '#E30613', '#FFFFFF', 'solid'),
  c('casa-pia', 'Casa Pia', 'CAC', 'POR', 'POR_1', 62, 'Municipal de Rio Maior', '#111111', '#FFFFFF', 'solid'),
  c('estoril', 'Estoril Praia', 'EPF', 'POR', 'POR_1', 63, 'António Coimbra da Mota', '#FFDD00', '#005CA9', 'solid'),
  c('estrela-amadora', 'Estrela da Amadora', 'CFE', 'POR', 'POR_1', 64, 'José Gomes', '#E30613', '#00843D', 'stripes'),
  c('famalicao', 'Famalicão', 'FCF', 'POR', 'POR_1', 68, 'Municipal de Famalicão', '#003DA5', '#FFFFFF', 'solid'),
  c('gil-vicente', 'Gil Vicente', 'GVF', 'POR', 'POR_1', 68, 'Cidade de Barcelos', '#E30613', '#005CA9', 'solid'),
  c('maritimo', 'Marítimo', 'CSM', 'POR', 'POR_1', 63, 'Estádio do Marítimo', '#00843D', '#E30613', 'stripes'),
  c('moreirense', 'Moreirense', 'MFC', 'POR', 'POR_1', 66, 'Joaquim de Almeida Freitas', '#00843D', '#FFFFFF', 'hoops'),
  c('nacional', 'Nacional', 'CDN', 'POR', 'POR_1', 63, 'Estádio da Madeira', '#111111', '#FFFFFF', 'hoops'),
  c('porto', 'Porto', 'FCP', 'POR', 'POR_1', 86, 'Estádio do Dragão', '#003893', '#FFFFFF', 'stripes'),
  c('rio-ave', 'Rio Ave', 'RAF', 'POR', 'POR_1', 64, 'Estádio dos Arcos', '#00843D', '#FFFFFF', 'stripes'),
  c('santa-clara', 'Santa Clara', 'STC', 'POR', 'POR_1', 70, 'São Miguel', '#E30613', '#FFFFFF', 'solid'),
  c('sporting-cp', 'Sporting CP', 'SCP', 'POR', 'POR_1', 84, 'José Alvalade', '#00843D', '#FFFFFF', 'hoops'),
  c('vitoria-guimaraes', 'Vitória de Guimarães', 'VSC', 'POR', 'POR_1', 72, 'D. Afonso Henriques', '#FFFFFF', '#111111', 'solid'),

  // =========================================================================
  // LOWER-LEAGUE REBUILD & RELEGATION DIVISIONS (10 clubs each)
  // =========================================================================
  // ENG_3 — EFL League One
  c('leicester', 'Leicester City', 'LEI', 'ENG', 'ENG_3', 59, 'King Power Stadium', '#003090', '#FDBE11', 'solid'),
  c('oxford-utd', 'Oxford United', 'OXF', 'ENG', 'ENG_3', 55, 'Kassam Stadium', '#FFDD00', '#002F6C', 'solid'),
  c('sheffield-wed', 'Sheffield Wednesday', 'SHW', 'ENG', 'ENG_3', 57, 'Hillsborough', '#0055A4', '#FFFFFF', 'stripes'),
  c('reading', 'Reading', 'REA', 'ENG', 'ENG_3', 54, 'SCL Stadium', '#004B9B', '#FFFFFF', 'hoops'),
  c('barnsley', 'Barnsley', 'BAR3', 'ENG', 'ENG_3', 53, 'Oakwell', '#E21836', '#FFFFFF', 'solid'),
  c('blackpool', 'Blackpool', 'BLP', 'ENG', 'ENG_3', 53, 'Bloomfield Road', '#F68712', '#FFFFFF', 'solid'),
  c('huddersfield', 'Huddersfield Town', 'HUD', 'ENG', 'ENG_3', 55, "John Smith's Stadium", '#0E63AD', '#FFFFFF', 'stripes'),
  c('rotherham', 'Rotherham United', 'ROT', 'ENG', 'ENG_3', 52, 'New York Stadium', '#E30613', '#FFFFFF', 'solid'),
  c('wigan', 'Wigan Athletic', 'WIG', 'ENG', 'ENG_3', 53, 'Brick Community Stadium', '#005CA9', '#FFFFFF', 'stripes'),
  c('peterborough', 'Peterborough United', 'PET', 'ENG', 'ENG_3', 53, 'London Road', '#0055A4', '#FFFFFF', 'solid'),

  // ESP_3 — Primera Federación
  c('zaragoza', 'Real Zaragoza', 'ZAR', 'ESP', 'ESP_3', 56, 'La Romareda', '#FFFFFF', '#004B9B', 'solid'),
  c('huesca', 'Huesca', 'HUE', 'ESP', 'ESP_3', 55, 'El Alcoraz', '#003882', '#C8102E', 'stripes'),
  c('mirandes', 'Mirandés', 'MIR', 'ESP', 'ESP_3', 54, 'Anduva', '#E30613', '#111111', 'solid'),
  c('cultural-leonesa', 'Cultural Leonesa', 'CUL', 'ESP', 'ESP_3', 52, 'Reino de León', '#FFFFFF', '#111111', 'solid'),
  c('ponferradina', 'Ponferradina', 'PON', 'ESP', 'ESP_3', 52, 'El Toralín', '#0055A4', '#FFFFFF', 'stripes'),
  c('gimnastic', 'Gimnàstic', 'GIM', 'ESP', 'ESP_3', 52, 'Nou Estadi', '#D71920', '#FFFFFF', 'solid'),
  c('murcia', 'Real Murcia', 'MUR', 'ESP', 'ESP_3', 53, 'Enrique Roca', '#D71920', '#FFFFFF', 'solid'),
  c('recreativo', 'Recreativo', 'REC', 'ESP', 'ESP_3', 51, 'Nuevo Colombino', '#0055A4', '#FFFFFF', 'stripes'),
  c('racing-ferrol', 'Racing Ferrol', 'RFE', 'ESP', 'ESP_3', 52, 'A Malata', '#00843D', '#FFFFFF', 'solid'),
  c('cartagena', 'Cartagena', 'CRT', 'ESP', 'ESP_3', 53, 'Cartagonova', '#111111', '#FFFFFF', 'stripes'),

  // ITA_3 — Serie C
  c('bari', 'Bari', 'BARI', 'ITA', 'ITA_3', 55, 'San Nicola', '#FFFFFF', '#D71920', 'solid'),
  c('spezia', 'Spezia', 'SPE', 'ITA', 'ITA_3', 55, 'Alberto Picco', '#FFFFFF', '#111111', 'solid'),
  c('reggiana', 'Reggiana', 'REG', 'ITA', 'ITA_3', 54, 'Città del Tricolore', '#8E1F2F', '#FFFFFF', 'solid'),
  c('pescara', 'Pescara', 'PES', 'ITA', 'ITA_3', 53, 'Adriatico', '#87CEEB', '#FFFFFF', 'stripes'),
  c('catania', 'Catania', 'CAT', 'ITA', 'ITA_3', 54, 'Angelo Massimino', '#E30613', '#0055A4', 'stripes'),
  c('crotone', 'Crotone', 'CRO', 'ITA', 'ITA_3', 52, 'Ezio Scida', '#002D72', '#C8102E', 'stripes'),
  c('ternana', 'Ternana', 'TER', 'ITA', 'ITA_3', 52, 'Libero Liberati', '#00843D', '#E30613', 'stripes'),
  c('perugia', 'Perugia', 'PER', 'ITA', 'ITA_3', 52, 'Renato Curi', '#E30613', '#FFFFFF', 'solid'),
  c('triestina', 'Triestina', 'TRI', 'ITA', 'ITA_3', 51, 'Nereo Rocco', '#D71920', '#FFFFFF', 'solid'),
  c('salernitana', 'Salernitana', 'SAL', 'ITA', 'ITA_3', 55, 'Arechi', '#8B1E2D', '#FFFFFF', 'solid'),

  // GER_3 — 3. Liga
  c('dusseldorf', 'Fortuna Düsseldorf', 'F95', 'GER', 'GER_3', 57, 'Merkur Spiel-Arena', '#E30613', '#FFFFFF', 'solid'),
  c('hansa-rostock', 'Hansa Rostock', 'FCH3', 'GER', 'GER_3', 54, 'Ostseestadion', '#0055A4', '#FFFFFF', 'solid'),
  c('1860-munich', '1860 Munich', 'M60', 'GER', 'GER_3', 53, 'Grünwalder Stadion', '#007DC5', '#FFFFFF', 'stripes'),
  c('rot-weiss-essen', 'Rot-Weiss Essen', 'RWE', 'GER', 'GER_3', 52, 'Stadion an der Hafenstraße', '#D71920', '#FFFFFF', 'solid'),
  c('duisburg', 'MSV Duisburg', 'MSV', 'GER', 'GER_3', 52, 'Schauinsland-Reisen-Arena', '#0055A4', '#FFFFFF', 'hoops'),
  c('aachen', 'Alemannia Aachen', 'AAC', 'GER', 'GER_3', 51, 'Tivoli', '#FFDD00', '#111111', 'solid'),
  c('saarbrucken', '1. FC Saarbrücken', 'FCS', 'GER', 'GER_3', 52, 'Ludwigspark', '#003882', '#111111', 'stripes'),
  c('aue', 'Erzgebirge Aue', 'AUE', 'GER', 'GER_3', 51, 'Erzgebirgsstadion', '#582C83', '#FFFFFF', 'solid'),
  c('ingolstadt', 'Ingolstadt 04', 'FCI', 'GER', 'GER_3', 52, 'Audi Sportpark', '#111111', '#E30613', 'solid'),
  c('wiesbaden', 'Wehen Wiesbaden', 'WIE', 'GER', 'GER_3', 52, 'Brita-Arena', '#D71920', '#111111', 'stripes'),

  // FRA_3 — Ligue 3
  c('bastia', 'Bastia', 'BAS', 'FRA', 'FRA_3', 54, 'Armand Cesari', '#0055A4', '#FFFFFF', 'solid'),
  c('amiens', 'Amiens', 'AMI', 'FRA', 'FRA_3', 54, 'Crédit Agricole la Licorne', '#FFFFFF', '#111111', 'solid'),
  c('valenciennes', 'Valenciennes', 'VAL3', 'FRA', 'FRA_3', 51, 'Stade du Hainaut', '#E30613', '#FFFFFF', 'solid'),
  c('nimes', 'Nîmes', 'NIM', 'FRA', 'FRA_3', 50, 'Stade des Antonins', '#E30613', '#FFFFFF', 'solid'),
  c('chateauroux', 'Châteauroux', 'CHT', 'FRA', 'FRA_3', 49, 'Gaston Petit', '#003882', '#E30613', 'stripes'),
  c('concarneau', 'Concarneau', 'CON', 'FRA', 'FRA_3', 49, 'Guy Piriou', '#003882', '#FFFFFF', 'solid'),
  c('quevilly', 'Quevilly-Rouen', 'QRM', 'FRA', 'FRA_3', 50, 'Robert Diochon', '#E30613', '#FFDD00', 'solid'),
  c('orleans', 'Orléans', 'ORL', 'FRA', 'FRA_3', 50, 'Stade de la Source', '#FFDD00', '#E30613', 'solid'),
  c('rouen', 'Rouen', 'ROU', 'FRA', 'FRA_3', 49, 'Robert Diochon', '#D71920', '#FFFFFF', 'solid'),
  c('versailles', 'Versailles', 'VER3', 'FRA', 'FRA_3', 49, 'Jean Bouin Annexe', '#003882', '#FFFFFF', 'solid'),

  // NED_2 — Eerste Divisie
  c('heracles', 'Heracles Almelo', 'HER', 'NED', 'NED_2', 57, 'Asito Stadion', '#111111', '#FFFFFF', 'stripes'),
  c('nac-breda', 'NAC Breda', 'NAC', 'NED', 'NED_2', 57, 'Rat Verlegh Stadion', '#FFDD00', '#111111', 'sash'),
  c('volendam', 'FC Volendam', 'VOL', 'NED', 'NED_2', 56, 'Kras Stadion', '#F36E21', '#111111', 'solid'),
  c('de-graafschap', 'De Graafschap', 'GRA2', 'NED', 'NED_2', 55, 'De Vijverberg', '#0055A4', '#FFFFFF', 'hoops'),
  c('roda-jc', 'Roda JC', 'ROD2', 'NED', 'NED_2', 54, 'Parkstad Limburg', '#FFDD00', '#111111', 'solid'),
  c('vvv-venlo', 'VVV-Venlo', 'VVV', 'NED', 'NED_2', 52, 'De Koel', '#FFDD00', '#111111', 'solid'),
  c('fc-emmen', 'FC Emmen', 'EMM', 'NED', 'NED_2', 53, 'De Oude Meerdijk', '#E30613', '#FFFFFF', 'solid'),
  c('mvv', 'MVV Maastricht', 'MVV', 'NED', 'NED_2', 51, 'De Geusselt', '#D71920', '#FFFFFF', 'solid'),
  c('fc-eindhoven', 'FC Eindhoven', 'EIN', 'NED', 'NED_2', 52, 'Jan Louwers Stadion', '#0055A4', '#FFFFFF', 'stripes'),
  c('den-bosch', 'FC Den Bosch', 'DBO', 'NED', 'NED_2', 52, 'De Vliert', '#0055A4', '#FFFFFF', 'solid'),

  // POR_2 — Liga Portugal 2
  c('avs', 'AVS', 'AVS', 'POR', 'POR_2', 57, 'Estádio do CD Aves', '#E30613', '#FFFFFF', 'solid'),
  c('tondela', 'Tondela', 'TON', 'POR', 'POR_2', 56, 'João Cardoso', '#FFDD00', '#00843D', 'stripes'),
  c('boavista', 'Boavista', 'BOA', 'POR', 'POR_2', 56, 'Estádio do Bessa', '#111111', '#FFFFFF', 'halves'),
  c('chaves', 'Chaves', 'CHA2', 'POR', 'POR_2', 55, 'Eng. Manuel Branco Teixeira', '#D71920', '#003882', 'stripes'),
  c('farense', 'Farense', 'FAR', 'POR', 'POR_2', 55, 'São Luís', '#111111', '#FFFFFF', 'halves'),
  c('vizela', 'Vizela', 'VIZ', 'POR', 'POR_2', 55, 'Estádio do FC Vizela', '#0055A4', '#FFFFFF', 'solid'),
  c('portimonense', 'Portimonense', 'PTM', 'POR', 'POR_2', 54, 'Municipal de Portimão', '#111111', '#FFFFFF', 'stripes'),
  c('feirense', 'Feirense', 'FEI', 'POR', 'POR_2', 52, 'Marcolino de Castro', '#0055A4', '#FFFFFF', 'solid'),
  c('pacos-ferreira', 'Paços de Ferreira', 'PAF', 'POR', 'POR_2', 53, 'Capital do Móvel', '#FFDD00', '#00843D', 'solid'),
  c('leixoes', 'Leixões', 'LEI2', 'POR', 'POR_2', 52, 'Estádio do Mar', '#D71920', '#FFFFFF', 'solid'),

  // =========================================================================
  // EUROPEAN GUEST CLUBS (for full UCL/UEL/UECL fields)
  // =========================================================================
  c('celtic', 'Celtic', 'CLT', 'SCO', 'EUR', 77, 'Celtic Park', '#009E49', '#FFFFFF', 'hoops', { isEuropeanGuest: true }),
  c('rangers', 'Rangers', 'RAN', 'SCO', 'EUR', 74, 'Ibrox Stadium', '#0055A4', '#FFFFFF', 'solid', { isEuropeanGuest: true }),
  c('club-brugge', 'Club Brugge', 'CLU', 'BEL', 'EUR', 76, 'Jan Breydel Stadium', '#0055A4', '#111111', 'stripes', { isEuropeanGuest: true }),
  c('anderlecht', 'Anderlecht', 'AND2', 'BEL', 'EUR', 72, 'Lotto Park', '#FFFFFF', '#4F2D7F', 'solid', { isEuropeanGuest: true }),
  c('rb-salzburg', 'Red Bull Salzburg', 'RBS', 'AUT', 'EUR', 75, 'Red Bull Arena Salzburg', '#FFFFFF', '#DD0741', 'solid', { isEuropeanGuest: true }),
  c('sturm-graz', 'Sturm Graz', 'STU', 'AUT', 'EUR', 71, 'Merkur Arena', '#111111', '#FFFFFF', 'solid', { isEuropeanGuest: true }),
  c('shakhtar', 'Shakhtar Donetsk', 'SHK', 'UKR', 'EUR', 75, 'Arena Lviv', '#F36E21', '#111111', 'stripes', { isEuropeanGuest: true }),
  c('dynamo-kyiv', 'Dynamo Kyiv', 'DYK', 'UKR', 'EUR', 72, 'Valeriy Lobanovskyi', '#FFFFFF', '#0055A4', 'solid', { isEuropeanGuest: true }),
  c('galatasaray', 'Galatasaray', 'GAL', 'TUR', 'EUR', 79, 'RAMS Park', '#A90432', '#FDB912', 'halves', { isEuropeanGuest: true }),
  c('fenerbahce', 'Fenerbahçe', 'FEN', 'TUR', 'EUR', 78, 'Şükrü Saracoğlu', '#FFED00', '#002D72', 'stripes', { isEuropeanGuest: true }),
  c('olympiacos', 'Olympiacos', 'OLY', 'GRE', 'EUR', 75, 'Karaiskakis Stadium', '#D71920', '#FFFFFF', 'stripes', { isEuropeanGuest: true }),
  c('paok', 'PAOK', 'PAO', 'GRE', 'EUR', 72, 'Toumba Stadium', '#111111', '#FFFFFF', 'stripes', { isEuropeanGuest: true }),
  c('slavia-prague', 'Slavia Prague', 'SLA', 'CZE', 'EUR', 73, 'Fortuna Arena', '#E30613', '#FFFFFF', 'halves', { isEuropeanGuest: true }),
  c('sparta-prague', 'Sparta Prague', 'SPR', 'CZE', 'EUR', 72, 'epet ARENA', '#8B1E2D', '#FFFFFF', 'solid', { isEuropeanGuest: true }),
  c('young-boys', 'Young Boys', 'YB', 'SUI', 'EUR', 72, 'Wankdorf', '#FFDD00', '#111111', 'solid', { isEuropeanGuest: true }),
  c('fc-basel', 'FC Basel', 'BSL', 'SUI', 'EUR', 71, 'St. Jakob-Park', '#E30613', '#003882', 'halves', { isEuropeanGuest: true }),
  c('fc-copenhagen', 'FC Copenhagen', 'FCK2', 'DEN', 'EUR', 73, 'Parken Stadium', '#FFFFFF', '#003882', 'solid', { isEuropeanGuest: true }),
  c('bodo-glimt', 'Bodø/Glimt', 'BOD', 'NOR', 'EUR', 73, 'Aspmyra Stadion', '#FFD100', '#111111', 'solid', { isEuropeanGuest: true }),
];

export const CLUB_BY_ID: Record<string, ClubDef> = Object.fromEntries(
  CLUBS.map((club) => [club.id, club]),
);

export const EUROPEAN_GUEST_IDS = CLUBS.filter((x) => x.isEuropeanGuest).map((x) => x.id);

export function getClubIdsForLeague(leagueId: string): string[] {
  return CLUBS.filter((x) => x.leagueId === leagueId).map((x) => x.id);
}
