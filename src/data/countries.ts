import type { Confederation, CountryDef } from '../engine/types';

const POOLS = {
  english: {
    first: ['Callum', 'Declan', 'Jude', 'Mason', 'Ben', 'Liam', 'Harry', 'Jack', 'Owen', 'Kieran', 'Reece', 'Harvey', 'Tyler', 'Alfie', 'Toby', 'Nathan', 'Adam', 'Sam', 'Connor', 'Lewis'],
    last: ['Walker', 'Barker', 'Hughes', 'Fletcher', 'Dawson', 'Bennett', 'Graham', 'Porter', 'Ward', 'Palmer', 'Harrison', 'Turner', 'Clarke', 'Brooks', 'Ellis', 'Foster', 'Sutton', 'Shaw', 'Bates', 'Morton'],
  },
  spanish: {
    first: ['Mateo', 'Iker', 'Diego', 'Sergio', 'Pablo', 'Gorka', 'Álvaro', 'Hugo', 'Raúl', 'Unai', 'Adrián', 'Lucas', 'Martín', 'Javier', 'Rubén', 'Marcos', 'Aitor', 'David', 'Carlos', 'Iván'],
    last: ['Navarro', 'Herrera', 'Domínguez', 'Morales', 'Serrano', 'Vega', 'Ríos', 'Delgado', 'Ortega', 'Mendoza', 'Cano', 'Blanco', 'Ibarra', 'Salazar', 'Peña', 'Nieto', 'Pardo', 'Aguilar', 'Molina', 'Ramos'],
  },
  italian: {
    first: ['Lorenzo', 'Matteo', 'Federico', 'Davide', 'Niccolò', 'Simone', 'Giacomo', 'Andrea', 'Alessandro', 'Marco', 'Tommaso', 'Edoardo', 'Filippo', 'Riccardo', 'Samuele', 'Pietro', 'Gabriele', 'Luca', 'Stefano', 'Daniele'],
    last: ['Moretti', 'Conti', 'Rizzi', 'Galli', 'Ferrara', 'Marini', 'De Luca', 'Cattaneo', 'Ferretti', 'Lombardi', 'Pellegrini', 'Sartori', 'Barbieri', 'Vitale', 'Greco', 'Fontana', 'Caruso', 'Grassi', 'Bianchi', 'Esposito'],
  },
  german: {
    first: ['Jonas', 'Lukas', 'Max', 'Tim', 'Niklas', 'Florian', 'Jan', 'Stefan', 'Felix', 'Philipp', 'Leon', 'Tobias', 'David', 'Moritz', 'Simon', 'Marco', 'Erik', 'Kevin', 'Dennis', 'Fabian'],
    last: ['Weber', 'Keller', 'Bauer', 'Hoffmann', 'Schmitt', 'Braun', 'Krüger', 'Neumann', 'Werner', 'Hartmann', 'Brandt', 'Koch', 'Vogel', 'Richter', 'Schulz', 'Franke', 'Wolf', 'Berger', 'Winkler', 'Roth'],
  },
  french: {
    first: ['Théo', 'Lucas', 'Kylian', 'Antoine', 'Mathis', 'Yanis', 'Romain', 'Julien', 'Nolan', 'Hugo', 'Benoît', 'Clément', 'Enzo', 'Mickaël', 'Baptiste', 'Sébastien', 'Thomas', 'Bastien', 'Adrien', 'Florian'],
    last: ['Laurent', 'Mercier', 'Moreau', 'Girard', 'Dupont', 'Bernard', 'Faure', 'Lefèvre', 'Roux', 'Gauthier', 'Perrin', 'Clement', 'Chevalier', 'Benoit', 'Masson', 'Marchand', 'Garnier', 'Lemaire', 'Bonnet', 'Lambert'],
  },
  dutch: {
    first: ['Daan', 'Sem', 'Bram', 'Luuk', 'Thijs', 'Sven', 'Joris', 'Rick', 'Niels', 'Bas', 'Wouter', 'Tijn', 'Koen', 'Stijn', 'Jesse', 'Mees', 'Joost', 'Ruben', 'Matthijs', 'Gert'],
    last: ['de Vries', 'Bakker', 'Jansen', 'Visser', 'Smit', 'Mulder', 'de Jong', 'Bos', 'van Dijk', 'Kok', 'Peters', 'Hendriks', 'van der Berg', 'Brouwer', 'de Boer', 'Kramer', 'Vos', 'Kuipers', 'Vermeer', 'Dekker'],
  },
  portuguese: {
    first: ['Tiago', 'Diogo', 'Rafael', 'Gonçalo', 'João', 'Rúben', 'Fábio', 'André', 'Bruno', 'Henrique', 'Miguel', 'Pedro', 'Nuno', 'Tomás', 'Vasco', 'Afonso', 'Duarte', 'Dinis', 'Guilherme', 'Sérgio'],
    last: ['Ferreira', 'Mendes', 'Correia', 'Sousa', 'Monteiro', 'Ribeiro', 'Teixeira', 'Nogueira', 'Lopes', 'Pinto', 'Carvalho', 'Marques', 'Gomes', 'Azevedo', 'Rocha', 'Dias', 'Fonseca', 'Brito', 'Tavares', 'Mota'],
  },
  northAfrican: {
    first: ['Youssef', 'Omar', 'Karim', 'Tariq', 'Amine', 'Hakim', 'Mehdi', 'Rami', 'Sami', 'Ziad', 'Nabil', 'Bilal', 'Mostafa', 'Marwan', 'Walid', 'Ibrahim', 'Hamza', 'Sofiane', 'Fares', 'Adel'],
    last: ['El-Mansour', 'Hassan', 'Bennani', 'Mansour', 'Haddad', 'Chraibi', 'Tazi', 'Soliman', 'Farouk', 'Saad', 'Nasser', 'Khelifi', 'Slimani', 'Kamel', 'Amer', 'Ghanem', 'Darwish', 'Bouzid', 'Brahimi', 'Salem'],
  },
  westAfrican: {
    first: ['Samuel', 'Ibrahima', 'Moussa', 'Kofi', 'Sadio', 'Chinedu', 'Tunde', 'Cheick', 'Bakary', 'Abdoulaye', 'Pape', 'Kwame', 'Ousmane', 'Lamine', 'Fode', 'Bamba', 'Emmanuel', 'Daniel', 'Gideon', 'Emeka'],
    last: ['Diallo', 'Traoré', 'Okafor', 'Mensah', 'Sow', 'Coulibaly', 'Adeyemi', 'Sarr', 'Touré', 'Boateng', 'Ndiaye', 'Balogun', 'Keita', 'Bassey', 'Camara', 'Konaté', 'Cissé', 'Appiah', 'Osei', 'Eze'],
  },
  latinAmerican: {
    first: ['Nicolás', 'Facundo', 'Gabriel', 'Matías', 'Santiago', 'Thiago', 'Enzo', 'Caio', 'Breno', 'Rafael', 'Joaquín', 'Lautaro', 'Ramiro', 'Bruno', 'Gustavo', 'Dario', 'Emiliano', 'Fabián', 'Luis', 'Felipe'],
    last: ['Almeida', 'Pereira', 'Gutiérrez', 'Acosta', 'Peralta', 'Romero', 'Cabrera', 'Cardoso', 'Rojas', 'Silveira', 'Vargas', 'Barros', 'Benítez', 'Castro', 'Duarte', 'Figueroa', 'Núñez', 'Santana', 'Correa', 'Sosa'],
  },
  nordic: {
    first: ['Erik', 'Mikkel', 'Anders', 'Kasper', 'Magnus', 'Sander', 'Viktor', 'Oskar', 'Jonas', 'Lasse', 'Emil', 'Henrik', 'Mads', 'Filip', 'Tobias', 'Niko', 'Kalle', 'Joonas', 'Rasmus', 'Einar'],
    last: ['Hansen', 'Nielsen', 'Lindqvist', 'Bergström', 'Solberg', 'Kristensen', 'Dahl', 'Nyman', 'Holm', 'Eklund', 'Halvorsen', 'Møller', 'Lund', 'Vik', 'Svensson', 'Mäkinen', 'Korhonen', 'Strand', 'Birk', 'Bakke'],
  },
  asian: {
    first: ['Takumi', 'Kenji', 'Min-jae', 'Ji-hoon', 'Haruto', 'Sora', 'Daichi', 'Riku', 'Seung-ho', 'Wei', 'Jun', 'Arjun', 'Rohan', 'Ali', 'Reza', 'Saeed', 'Faisal', 'Omar', 'Hadi', 'Kaito'],
    last: ['Tanaka', 'Sato', 'Kim', 'Park', 'Lee', 'Takahashi', 'Watanabe', 'Choi', 'Nakamura', 'Kobayashi', 'Zhang', 'Chen', 'Sharma', 'Patel', 'Al-Harbi', 'Al-Qahtani', 'Mohammadi', 'Hosseini', 'Ito', 'Yoshida'],
  },
  easternEuro: {
    first: ['Luka', 'Marko', 'Jakub', 'Piotr', 'Ivan', 'Matej', 'Stefan', 'Dusan', 'Tomas', 'Milan', 'Andrej', 'Marek', 'Filip', 'Aleksandar', 'Kamil', 'Bartosz', 'Nemanja', 'Vlad', 'Radu', 'Oleksiy'],
    last: ['Kovač', 'Nowak', 'Horváth', 'Petrović', 'Babić', 'Novák', 'Kowalski', 'Varga', 'Popović', 'Ilie', 'Duda', 'Zieliński', 'Stojanović', 'Popa', 'Shevchenko', 'Kovalenko', 'Kolar', 'Janković', 'Marinescu', 'Tkachuk'],
  },
};

function makeCountry(
  code: string,
  name: string,
  confederation: Confederation,
  strength: number,
  continentalCup: string,
  primary: string,
  secondary: string,
  pool: keyof typeof POOLS,
): CountryDef {
  return {
    code,
    name,
    confederation,
    strength,
    continentalCup,
    colors: { primary, secondary, pattern: 'solid' },
    firstNames: POOLS[pool].first,
    lastNames: POOLS[pool].last,
  };
}

export const COUNTRIES: CountryDef[] = [
  // UEFA
  makeCountry('ENG', 'England', 'UEFA', 89, 'UEFA European Championship', '#FFFFFF', '#0B2D6E', 'english'),
  makeCountry('FRA', 'France', 'UEFA', 92, 'UEFA European Championship', '#002654', '#ED2939', 'french'),
  makeCountry('ESP', 'Spain', 'UEFA', 93, 'UEFA European Championship', '#C60B1E', '#FFC400', 'spanish'),
  makeCountry('GER', 'Germany', 'UEFA', 88, 'UEFA European Championship', '#FFFFFF', '#111111', 'german'),
  makeCountry('ITA', 'Italy', 'UEFA', 85, 'UEFA European Championship', '#0066B2', '#FFFFFF', 'italian'),
  makeCountry('NED', 'Netherlands', 'UEFA', 86, 'UEFA European Championship', '#F36C21', '#111111', 'dutch'),
  makeCountry('POR', 'Portugal', 'UEFA', 88, 'UEFA European Championship', '#DA291C', '#006600', 'portuguese'),
  makeCountry('BEL', 'Belgium', 'UEFA', 82, 'UEFA European Championship', '#C8102E', '#111111', 'french'),
  makeCountry('CRO', 'Croatia', 'UEFA', 80, 'UEFA European Championship', '#E30613', '#FFFFFF', 'easternEuro'),
  makeCountry('SUI', 'Switzerland', 'UEFA', 78, 'UEFA European Championship', '#DA291C', '#FFFFFF', 'german'),
  makeCountry('DEN', 'Denmark', 'UEFA', 79, 'UEFA European Championship', '#C60C30', '#FFFFFF', 'nordic'),
  makeCountry('AUT', 'Austria', 'UEFA', 77, 'UEFA European Championship', '#ED2939', '#FFFFFF', 'german'),
  makeCountry('SWE', 'Sweden', 'UEFA', 75, 'UEFA European Championship', '#FECC00', '#006AA7', 'nordic'),
  makeCountry('NOR', 'Norway', 'UEFA', 76, 'UEFA European Championship', '#BA0C2F', '#00205B', 'nordic'),
  makeCountry('POL', 'Poland', 'UEFA', 75, 'UEFA European Championship', '#FFFFFF', '#DC143C', 'easternEuro'),
  makeCountry('UKR', 'Ukraine', 'UEFA', 74, 'UEFA European Championship', '#FFD500', '#0057B7', 'easternEuro'),
  makeCountry('TUR', 'Turkey', 'UEFA', 77, 'UEFA European Championship', '#E30A17', '#FFFFFF', 'northAfrican'),
  makeCountry('SRB', 'Serbia', 'UEFA', 75, 'UEFA European Championship', '#C6363C', '#FFFFFF', 'easternEuro'),
  makeCountry('SCO', 'Scotland', 'UEFA', 74, 'UEFA European Championship', '#003087', '#FFFFFF', 'english'),
  makeCountry('WAL', 'Wales', 'UEFA', 72, 'UEFA European Championship', '#D30731', '#FFFFFF', 'english'),
  makeCountry('IRL', 'Republic of Ireland', 'UEFA', 70, 'UEFA European Championship', '#009A49', '#FFFFFF', 'english'),
  makeCountry('NIR', 'Northern Ireland', 'UEFA', 66, 'UEFA European Championship', '#009A49', '#FFFFFF', 'english'),
  makeCountry('GRE', 'Greece', 'UEFA', 74, 'UEFA European Championship', '#0D5EAF', '#FFFFFF', 'italian'),
  makeCountry('CZE', 'Czechia', 'UEFA', 73, 'UEFA European Championship', '#D7141A', '#11457E', 'easternEuro'),
  makeCountry('ROU', 'Romania', 'UEFA', 72, 'UEFA European Championship', '#FCD116', '#002B7F', 'easternEuro'),
  makeCountry('HUN', 'Hungary', 'UEFA', 73, 'UEFA European Championship', '#CE2939', '#477050', 'easternEuro'),
  makeCountry('FIN', 'Finland', 'UEFA', 67, 'UEFA European Championship', '#FFFFFF', '#003580', 'nordic'),
  makeCountry('ISL', 'Iceland', 'UEFA', 66, 'UEFA European Championship', '#02529C', '#DC1E35', 'nordic'),
  makeCountry('ALB', 'Albania', 'UEFA', 68, 'UEFA European Championship', '#E41E20', '#111111', 'italian'),
  makeCountry('GEO', 'Georgia', 'UEFA', 70, 'UEFA European Championship', '#FFFFFF', '#DA291C', 'easternEuro'),

  // CONMEBOL
  makeCountry('ARG', 'Argentina', 'CONMEBOL', 92, 'Copa América', '#74ACDF', '#FFFFFF', 'latinAmerican'),
  makeCountry('BRA', 'Brazil', 'CONMEBOL', 91, 'Copa América', '#FFDF00', '#009C3B', 'latinAmerican'),
  makeCountry('URU', 'Uruguay', 'CONMEBOL', 83, 'Copa América', '#5CBFEB', '#111111', 'latinAmerican'),
  makeCountry('COL', 'Colombia', 'CONMEBOL', 82, 'Copa América', '#FCD116', '#003893', 'latinAmerican'),
  makeCountry('ECU', 'Ecuador', 'CONMEBOL', 76, 'Copa América', '#FFD100', '#0033A0', 'latinAmerican'),
  makeCountry('CHI', 'Chile', 'CONMEBOL', 74, 'Copa América', '#D52B1E', '#0039A6', 'latinAmerican'),
  makeCountry('PAR', 'Paraguay', 'CONMEBOL', 73, 'Copa América', '#D52B1E', '#FFFFFF', 'latinAmerican'),
  makeCountry('PER', 'Peru', 'CONMEBOL', 71, 'Copa América', '#FFFFFF', '#D91023', 'latinAmerican'),
  makeCountry('VEN', 'Venezuela', 'CONMEBOL', 72, 'Copa América', '#6F1D2B', '#FCD116', 'latinAmerican'),
  makeCountry('BOL', 'Bolivia', 'CONMEBOL', 64, 'Copa América', '#007A3D', '#FFFFFF', 'latinAmerican'),

  // CAF
  makeCountry('EGY', 'Egypt', 'CAF', 76, 'Africa Cup of Nations', '#CE1126', '#FFFFFF', 'northAfrican'),
  makeCountry('MAR', 'Morocco', 'CAF', 83, 'Africa Cup of Nations', '#C1272D', '#006233', 'northAfrican'),
  makeCountry('SEN', 'Senegal', 'CAF', 81, 'Africa Cup of Nations', '#FFFFFF', '#00853F', 'westAfrican'),
  makeCountry('NGA', 'Nigeria', 'CAF', 79, 'Africa Cup of Nations', '#008751', '#FFFFFF', 'westAfrican'),
  makeCountry('CIV', 'Ivory Coast', 'CAF', 79, 'Africa Cup of Nations', '#F77F00', '#009E60', 'westAfrican'),
  makeCountry('ALG', 'Algeria', 'CAF', 77, 'Africa Cup of Nations', '#FFFFFF', '#006233', 'northAfrican'),
  makeCountry('CMR', 'Cameroon', 'CAF', 75, 'Africa Cup of Nations', '#007A5E', '#CE1126', 'westAfrican'),
  makeCountry('GHA', 'Ghana', 'CAF', 74, 'Africa Cup of Nations', '#FFFFFF', '#111111', 'westAfrican'),
  makeCountry('TUN', 'Tunisia', 'CAF', 73, 'Africa Cup of Nations', '#E70013', '#FFFFFF', 'northAfrican'),
  makeCountry('MLI', 'Mali', 'CAF', 74, 'Africa Cup of Nations', '#14B53A', '#FCD116', 'westAfrican'),
  makeCountry('RSA', 'South Africa', 'CAF', 71, 'Africa Cup of Nations', '#FFB612', '#007A4D', 'english'),
  makeCountry('COD', 'DR Congo', 'CAF', 73, 'Africa Cup of Nations', '#007FFF', '#CE1021', 'westAfrican'),
  makeCountry('GUI', 'Guinea', 'CAF', 69, 'Africa Cup of Nations', '#CE1126', '#FCD116', 'westAfrican'),
  makeCountry('CPV', 'Cape Verde', 'CAF', 70, 'Africa Cup of Nations', '#003893', '#FFFFFF', 'portuguese'),

  // AFC
  makeCountry('JPN', 'Japan', 'AFC', 82, 'AFC Asian Cup', '#003478', '#FFFFFF', 'asian'),
  makeCountry('KOR', 'South Korea', 'AFC', 79, 'AFC Asian Cup', '#C60C30', '#111111', 'asian'),
  makeCountry('AUS', 'Australia', 'AFC', 75, 'AFC Asian Cup', '#FFCD00', '#00843D', 'english'),
  makeCountry('IRN', 'Iran', 'AFC', 76, 'AFC Asian Cup', '#FFFFFF', '#239F40', 'asian'),
  makeCountry('KSA', 'Saudi Arabia', 'AFC', 72, 'AFC Asian Cup', '#006C35', '#FFFFFF', 'asian'),
  makeCountry('QAT', 'Qatar', 'AFC', 70, 'AFC Asian Cup', '#8A1538', '#FFFFFF', 'northAfrican'),
  makeCountry('IRQ', 'Iraq', 'AFC', 69, 'AFC Asian Cup', '#FFFFFF', '#007A3D', 'northAfrican'),
  makeCountry('JOR', 'Jordan', 'AFC', 68, 'AFC Asian Cup', '#CE1126', '#FFFFFF', 'northAfrican'),
  makeCountry('UZB', 'Uzbekistan', 'AFC', 70, 'AFC Asian Cup', '#FFFFFF', '#0099B5', 'easternEuro'),
  makeCountry('CHN', 'China', 'AFC', 64, 'AFC Asian Cup', '#DE2910', '#FFDE00', 'asian'),
  makeCountry('IDN', 'Indonesia', 'AFC', 63, 'AFC Asian Cup', '#CE1126', '#FFFFFF', 'dutch'),
  makeCountry('UAE', 'United Arab Emirates', 'AFC', 66, 'AFC Asian Cup', '#FFFFFF', '#00732F', 'northAfrican'),

  // CONCACAF
  makeCountry('USA', 'United States', 'CONCACAF', 80, 'CONCACAF Gold Cup', '#FFFFFF', '#002868', 'english'),
  makeCountry('MEX', 'Mexico', 'CONCACAF', 78, 'CONCACAF Gold Cup', '#006847', '#FFFFFF', 'spanish'),
  makeCountry('CAN', 'Canada', 'CONCACAF', 76, 'CONCACAF Gold Cup', '#FF0000', '#FFFFFF', 'english'),
  makeCountry('CRC', 'Costa Rica', 'CONCACAF', 69, 'CONCACAF Gold Cup', '#CE1126', '#002B7F', 'spanish'),
  makeCountry('PAN', 'Panama', 'CONCACAF', 70, 'CONCACAF Gold Cup', '#D21034', '#FFFFFF', 'spanish'),
  makeCountry('JAM', 'Jamaica', 'CONCACAF', 69, 'CONCACAF Gold Cup', '#FED100', '#009B3A', 'english'),
  makeCountry('HON', 'Honduras', 'CONCACAF', 65, 'CONCACAF Gold Cup', '#0073CF', '#FFFFFF', 'spanish'),
  makeCountry('HAI', 'Haiti', 'CONCACAF', 62, 'CONCACAF Gold Cup', '#00209F', '#D21034', 'french'),

  // OFC
  makeCountry('NZL', 'New Zealand', 'OFC', 66, 'OFC Nations Cup', '#FFFFFF', '#111111', 'english'),
  makeCountry('FIJ', 'Fiji', 'OFC', 48, 'OFC Nations Cup', '#68BFE5', '#111111', 'english'),
  makeCountry('TAH', 'Tahiti', 'OFC', 46, 'OFC Nations Cup', '#CE1126', '#FFFFFF', 'french'),
  makeCountry('NCL', 'New Caledonia', 'OFC', 45, 'OFC Nations Cup', '#0035AD', '#ED4135', 'french'),
  makeCountry('SOL', 'Solomon Islands', 'OFC', 44, 'OFC Nations Cup', '#0051BA', '#FCD116', 'english'),
  makeCountry('PNG', 'Papua New Guinea', 'OFC', 43, 'OFC Nations Cup', '#CE1126', '#FCD116', 'english'),
];

export const COUNTRY_BY_CODE: Record<string, CountryDef> = Object.fromEntries(
  COUNTRIES.map((c) => [c.code, c]),
);

export const CONFEDERATIONS: Confederation[] = [
  'UEFA', 'CONMEBOL', 'CAF', 'AFC', 'CONCACAF', 'OFC',
];

export function getCountriesByConfederation(conf: Confederation): CountryDef[] {
  return COUNTRIES.filter((c) => c.confederation === conf);
}
