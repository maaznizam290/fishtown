import { MenuLanguage } from '../../game/types';

export interface MenuCopy {
  play: string;
  continueGame: string;
  levelMap: string;
  settings: string;
  newGame: string;
  enterHarbor: string;
  loadingTagline: string;
  tapToEnter: string;
  backToMenu: string;
  chapterLabel: string;
  levelLabel: string;
  coinsLabel: string;
  xpLabel: string;
  settingsTitle: string;
  musicLabel: string;
  sfxLabel: string;
  fullscreenLabel: string;
  enterFullscreen: string;
  exitFullscreen: string;
  languageLabel: string;
  controlsLabel: string;
  controlsBoth: string;
  controlsKeyboard: string;
  controlsTouch: string;
  resetProgress: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  confirmReset: string;
  cancel: string;
  close: string;
  campaignTitle: string;
  campaignSubtitle: string;
  completedWord: string;
  lockedWord: string;
  introTitle: string;
  introHome: string;
  introMission: string;
  introObjective: string;
  startAdventure: string;
  newGameConfirmTitle: string;
  newGameConfirmBody: string;
  startFresh: string;
}

const COPY: Record<MenuLanguage, MenuCopy> = {
  en: {
    play: 'PLAY',
    continueGame: 'CONTINUE',
    levelMap: 'LEVEL MAP',
    settings: 'SETTINGS',
    newGame: 'New Game',
    enterHarbor: 'Enter Fish Town',
    loadingTagline: 'BUILD • FISH • GROW',
    tapToEnter: 'Tap anywhere or click to continue',
    backToMenu: 'Back to Menu',
    chapterLabel: 'Chapter',
    levelLabel: 'Level',
    coinsLabel: 'Coins',
    xpLabel: 'XP',
    settingsTitle: 'Harbor Settings',
    musicLabel: 'Ocean Music & Ambience',
    sfxLabel: 'Sound Effects',
    fullscreenLabel: 'Display Mode',
    enterFullscreen: 'Enter Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    languageLabel: 'Language',
    controlsLabel: 'Movement Controls',
    controlsBoth: 'Keyboard + Touch Joystick',
    controlsKeyboard: 'Keyboard (WASD / Arrows)',
    controlsTouch: 'On-Screen Touch Joystick',
    resetProgress: 'Reset Game Progress',
    resetConfirmTitle: 'Reset All Fish Town Progress?',
    resetConfirmBody: 'This will clear your coins, boats, buildings, stars, and return you to Level 1.',
    confirmReset: 'Yes, Reset Save',
    cancel: 'Cancel',
    close: 'Done',
    campaignTitle: '100-Level Coastal Campaign',
    campaignSubtitle: 'Explore all ten chapters from your home harbor to The Great Tidehaven',
    completedWord: 'Complete',
    lockedWord: 'Locked',
    introTitle: 'Welcome to Fish Town!',
    introHome: 'Meet your quiet coastal village—a cozy seaside home, a wooden harbor pier, and calm turquoise waters waiting to come alive.',
    introMission: 'Your mission is to rebuild Fish Town into a thriving fishing port: catch ocean species, upgrade vessels, build coastal stores, and grow a vibrant fisherman community.',
    introObjective: 'Your fishing adventure starts today! Visit the bait-and-tackle shop and purchase your first fishing rod.',
    startAdventure: 'Start Level 1',
    newGameConfirmTitle: 'Start a Brand-New Game?',
    newGameConfirmBody: 'Your current saved progress will be replaced and you will start fresh from Level 1.',
    startFresh: 'Start New Game',
  },
  es: {
    play: 'JUGAR',
    continueGame: 'CONTINUAR',
    levelMap: 'MAPA DE NIVELES',
    settings: 'AJUSTES',
    newGame: 'Nueva Partida',
    enterHarbor: 'Entrar a Fish Town',
    loadingTagline: 'BUILD • FISH • GROW',
    tapToEnter: 'Toca o haz clic para continuar',
    backToMenu: 'Volver al Menú',
    chapterLabel: 'Capítulo',
    levelLabel: 'Nivel',
    coinsLabel: 'Monedas',
    xpLabel: 'EXP',
    settingsTitle: 'Ajustes del Puerto',
    musicLabel: 'Música y Ambiente Marino',
    sfxLabel: 'Efectos de Sonido',
    fullscreenLabel: 'Pantalla',
    enterFullscreen: 'Pantalla Completa',
    exitFullscreen: 'Salir de Pantalla Completa',
    languageLabel: 'Idioma',
    controlsLabel: 'Controles de Movimiento',
    controlsBoth: 'Teclado + Joystick Táctil',
    controlsKeyboard: 'Teclado (WASD / Flechas)',
    controlsTouch: 'Joystick Táctil',
    resetProgress: 'Reiniciar Progreso',
    resetConfirmTitle: '¿Reiniciar todo el progreso?',
    resetConfirmBody: 'Se borrarán tus monedas, barcos, tiendas y estrellas para volver al Nivel 1.',
    confirmReset: 'Sí, Reiniciar',
    cancel: 'Cancelar',
    close: 'Listo',
    campaignTitle: 'Campaña Costera de 100 Niveles',
    campaignSubtitle: 'Explora los diez capítulos desde tu muelle hasta Gran Tidehaven',
    completedWord: 'Completado',
    lockedWord: 'Bloqueado',
    introTitle: '¡Bienvenido a Fish Town!',
    introHome: 'Conoce tu aldea costera: tu hogar junto al mar, el muelle de madera y aguas turquesas listas para explorar.',
    introMission: 'Tu misión es reconstruir Fish Town pescando nuevas especies, mejorando barcos y abriendo tiendas portuarias.',
    introObjective: 'Your fishing adventure starts today! Visit the bait-and-tackle shop and purchase your first fishing rod.',
    startAdventure: 'Comenzar Nivel 1',
    newGameConfirmTitle: '¿Iniciar Nueva Partida?',
    newGameConfirmBody: 'Se reemplazará tu partida guardada actual y comenzarás desde el Nivel 1.',
    startFresh: 'Iniciar Nueva Partida',
  },
  fr: {
    play: 'JOUER',
    continueGame: 'CONTINUER',
    levelMap: 'CARTE DES NIVEAUX',
    settings: 'PARAMÈTRES',
    newGame: 'Nouvelle Partie',
    enterHarbor: 'Entrer dans Fish Town',
    loadingTagline: 'BUILD • FISH • GROW',
    tapToEnter: 'Appuyez pour continuer',
    backToMenu: 'Retour au Menu',
    chapterLabel: 'Chapitre',
    levelLabel: 'Niveau',
    coinsLabel: 'Pièces',
    xpLabel: 'EXP',
    settingsTitle: 'Paramètres du Port',
    musicLabel: 'Musique & Ambiance Marine',
    sfxLabel: 'Effets Sonores',
    fullscreenLabel: 'Affichage',
    enterFullscreen: 'Plein Écran',
    exitFullscreen: 'Quitter Plein Écran',
    languageLabel: 'Langue',
    controlsLabel: 'Commandes',
    controlsBoth: 'Clavier + Joystick Tactile',
    controlsKeyboard: 'Clavier (WASD / Flèches)',
    controlsTouch: 'Joystick Tactile',
    resetProgress: 'Réinitialiser la Partie',
    resetConfirmTitle: 'Réinitialiser toute la progression ?',
    resetConfirmBody: 'Vos pièces, bateaux, boutiques et étoiles seront effacés et vous reviendrez au Niveau 1.',
    confirmReset: 'Oui, Réinitialiser',
    cancel: 'Annuler',
    close: 'Fermer',
    campaignTitle: 'Campagne Côtière (100 Niveaux)',
    campaignSubtitle: 'Parcourez dix chapitres jusqu’au Grand Tidehaven',
    completedWord: 'Terminé',
    lockedWord: 'Verrouillé',
    introTitle: 'Bienvenue à Fish Town !',
    introHome: 'Découvrez votre village côtier, votre maison face à la mer et la jetée de bois prête pour le départ.',
    introMission: 'Votre mission : rebâtir Fish Town, améliorer vos navires et développer votre communauté de pêcheurs.',
    introObjective: 'Your fishing adventure starts today! Visit the bait-and-tackle shop and purchase your first fishing rod.',
    startAdventure: 'Lancer le Niveau 1',
    newGameConfirmTitle: 'Démarrer une Nouvelle Partie ?',
    newGameConfirmBody: 'Votre sauvegarde actuelle sera remplacée et vous recommencerez au Niveau 1.',
    startFresh: 'Nouvelle Partie',
  },
  pt: {
    play: 'JOGAR',
    continueGame: 'CONTINUAR',
    levelMap: 'MAPA DE FASES',
    settings: 'AJUSTES',
    newGame: 'Novo Jogo',
    enterHarbor: 'Entrar em Fish Town',
    loadingTagline: 'BUILD • FISH • GROW',
    tapToEnter: 'Toque ou clique para continuar',
    backToMenu: 'Voltar ao Menu',
    chapterLabel: 'Capítulo',
    levelLabel: 'Nível',
    coinsLabel: 'Moedas',
    xpLabel: 'EXP',
    settingsTitle: 'Ajustes do Porto',
    musicLabel: 'Música e Som do Mar',
    sfxLabel: 'Efeitos Sonoros',
    fullscreenLabel: 'Tela',
    enterFullscreen: 'Tela Cheia',
    exitFullscreen: 'Sair da Tela Cheia',
    languageLabel: 'Idioma',
    controlsLabel: 'Controles',
    controlsBoth: 'Teclado + Joystick',
    controlsKeyboard: 'Teclado (WASD / Setas)',
    controlsTouch: 'Joystick na Tela',
    resetProgress: 'Reiniciar Progresso',
    resetConfirmTitle: 'Reiniciar todo o progresso?',
    resetConfirmBody: 'Suas moedas, barcos, lojas e estrelas serão apagados e você voltará ao Nível 1.',
    confirmReset: 'Sim, Reiniciar',
    cancel: 'Cancelar',
    close: 'Pronto',
    campaignTitle: 'Campanha Costeira de 100 Níveis',
    campaignSubtitle: 'Explore os dez capítulos até Grande Tidehaven',
    completedWord: 'Completo',
    lockedWord: 'Bloqueado',
    introTitle: 'Bem-vindo a Fish Town!',
    introHome: 'Conheça sua vila costeira: sua casa à beira-mar, o píer de madeira e o mar azul-turquesa.',
    introMission: 'Sua missão é reconstruir Fish Town pescando espécies raras, evoluindo barcos e construindo lojas.',
    introObjective: 'Your fishing adventure starts today! Visit the bait-and-tackle shop and purchase your first fishing rod.',
    startAdventure: 'Iniciar Nível 1',
    newGameConfirmTitle: 'Começar um Novo Jogo?',
    newGameConfirmBody: 'Seu progresso salvo atual será substituído e você começará do Nível 1.',
    startFresh: 'Novo Jogo',
  },
};

export function getMenuCopy(lang: MenuLanguage): MenuCopy {
  return COPY[lang] ?? COPY.en;
}
