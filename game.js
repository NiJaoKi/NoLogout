// Звуковые эффекты (Web Audio API)
const sfx = (function () {
    let ctx = null;
    function getCtx() {
        if (ctx) return ctx;
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { return null; }
        return ctx;
    }
    function play(freq, durationMs, type, gain) {
        const c = getCtx();
        if (!c) return;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.connect(g);
        g.connect(c.destination);
        osc.type = type || 'sine';
        osc.frequency.value = freq;
        const now = c.currentTime;
        g.gain.setValueAtTime(gain != null ? gain : 0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
        osc.start(now);
        osc.stop(now + durationMs / 1000);
    }
    function resume() {
        const c = getCtx();
        if (c && typeof c.resume === 'function') c.resume();
    }
    return {
        hit() { play(180, 70, 'sine', 0.14); setTimeout(() => play(120, 50, 'square', 0.06), 20); },
        enemyHit() { play(90, 100, 'sawtooth', 0.1); setTimeout(() => play(60, 80, 'sine', 0.08), 30); },
        tabSwitch() { play(520, 35, 'sine', 0.06); },
        resume
    };
})();

// Музыка и мелодии (Web Audio API)
const music = (function () {
    let ctx = null;
    let bgmInterval = null;
    const NOTES = { C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94,
        C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };
    function getCtx() {
        if (ctx) return ctx;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
        return ctx;
    }
    function playNote(freq, durMs, gain, type) {
        const c = getCtx();
        if (!c) return;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.connect(g);
        g.connect(c.destination);
        osc.type = type || 'sine';
        osc.frequency.value = typeof freq === 'string' ? (NOTES[freq] || 261.63) : freq;
        const now = c.currentTime;
        g.gain.setValueAtTime(gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + durMs / 1000);
        osc.start(now);
        osc.stop(now + durMs / 1000);
    }
    function playMelody(notes, gain, type) {
        let t = 0;
        notes.forEach(([n, d]) => {
            setTimeout(() => playNote(n, d, gain, type), t);
            t += d;
        });
    }
    function intro() {
        const mel = [['E4', 380], ['G4', 380], ['A4', 380], ['B4', 420], ['A4', 380], ['G4', 380], ['E4', 420],
            ['A4', 380], ['G4', 380], ['E4', 500]];
        playMelody(mel, 0.07, 'sine');
    }
    function outro() {
        const mel = [['A3', 550], ['G3', 550], ['E3', 550], ['D3', 600], ['C3', 800]];
        playMelody(mel, 0.06, 'sine');
    }
    function gameStart() {
        gameStop();
        resume();
        const c = getCtx();
        if (!c) return;
        const step = 3600;
        function tick() {
            playNote(220, 1600, 0.018, 'sine');
            playNote(277, 1600, 0.014, 'sine');
            playNote(329, 1600, 0.012, 'sine');
        }
        tick();
        bgmInterval = setInterval(tick, step);
    }
    function gameStop() {
        if (bgmInterval) { clearInterval(bgmInterval); bgmInterval = null; }
    }
    function resume() {
        const c = getCtx();
        if (c && typeof c.resume === 'function') c.resume();
    }
    return { intro, outro, gameStart, gameStop, resume };
})();

// Система редкости предметов
const itemRarity = {
    common: { name: 'Обычный', color: '#9d9d9d', class: 'common', multiplier: 1 },
    uncommon: { name: 'Необычный', color: '#1eff00', class: 'uncommon', multiplier: 1.2 },
    rare: { name: 'Редкий', color: '#0070dd', class: 'rare', multiplier: 1.5 },
    epic: { name: 'Эпический', color: '#a335ee', class: 'epic', multiplier: 2 },
    unique: { name: 'Уникальный', color: '#ff2fd6', class: 'unique', multiplier: 2.6 },
    legendary: { name: 'Легендарный', color: '#ff8000', class: 'legendary', multiplier: 3 },
    mythic: { name: 'Мифический', color: '#e6cc80', class: 'mythic', multiplier: 5 },
    divine: { name: 'Божественный', color: '#ffd700', class: 'divine', multiplier: 10 }
};

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'unique', 'legendary', 'mythic', 'divine'];

// Профессии (макс. уровень 100, прокачка усложняется)
const PROFESSION_MAX_LEVEL = 100;
const PROFESSION_XP_MULT = 1.08;

// Категории предметов
const itemCategories = {
    trash: { name: 'Мусор', icon: '🗑️', description: 'Ненужные предметы, которые можно продать' },
    craft: { name: 'Для крафта', icon: '🔨', description: 'Материалы для создания предметов' },
    resource: { name: 'Ресурс', icon: '💎', description: 'Ценные ресурсы' },
    trophy: { name: 'Трофей', icon: '🏆', description: 'Трофеи с побежденных врагов' },
    collectible: { name: 'Коллекционный', icon: '📦', description: 'Коллекционные предметы' },
    consumable: { name: 'Расходуемый', icon: '⚡', description: 'Расходуемые предметы' },
    quest: { name: 'Квестовый', icon: '📜', description: 'Предметы для заданий' },
    upgrade: { name: 'Для улучшения', icon: '⬆️', description: 'Материалы для улучшения предметов' }
};

const professionsConfig = {
    blacksmith: { key: 'blacksmith', icon: '⚒️', name: 'Кузнец', description: 'Создание и улучшение оружия и брони.', baseXpNeeded: 50 },
    alchemist: { key: 'alchemist', icon: '🧪', name: 'Алхимик', description: 'Создание зелий и улучшение их эффекта.', baseXpNeeded: 50 },
    hunter: { key: 'hunter', icon: '🏹', name: 'Охотник', description: 'Лучший дроп с монстров и дополнительные ресурсы.', baseXpNeeded: 50 },
    fisherman: { key: 'fisherman', icon: '🎣', name: 'Рыбак', description: 'Дополнительный доход и редкие рыбы в порту.', baseXpNeeded: 50 },
    cook: { key: 'cook', icon: '🍳', name: 'Повар', description: 'Готовит еду, усиливающую лечение и бафы.', baseXpNeeded: 50 },
    enchanter: { key: 'enchanter', icon: '✨', name: 'Чаровник', description: 'Накладывает магические эффекты на предметы.', baseXpNeeded: 50 },
    tailor: { key: 'tailor', icon: '🧵', name: 'Портной', description: 'Создает одежды и лёгкую броню с особыми бонусами.', baseXpNeeded: 50 },
    miner: { key: 'miner', icon: '⛏️', name: 'Шахтёр', description: 'Находит дополнительные руды и ресурсы в подземельях.', baseXpNeeded: 50 },
    lumberjack: { key: 'lumberjack', icon: '🌲', name: 'Дровосек', description: 'Собирает древесину, нужную для построек и крафта.', baseXpNeeded: 50 },
    scribe: { key: 'scribe', icon: '📜', name: 'Писец', description: 'Создаёт свитки и усиливает квестовые награды.', baseXpNeeded: 50 },
    jeweler: { key: 'jeweler', icon: '💎', name: 'Ювелир', description: 'Создает украшения и усиливает аксессуары.', baseXpNeeded: 50 },
    farmer: { key: 'farmer', icon: '🌾', name: 'Фермер', description: 'Выращивает урожай на участке и получает пассивные бонусы.', baseXpNeeded: 50 }
};

// Учётная запись системного администратора (клиентская, для одиночной игры)
const ADMIN_ACCOUNT = {
    login: 'ComeTose',
    password: 'Maks23052002'
};

// Игровое состояние
const gameState = {
    characterCreated: false,
    player: {
        name: '',
        class: '',
        level: 1,
        xp: 0,
        xpNeeded: 100,
        hp: 100,
        maxHP: 100,
        attack: 10,
        defense: 5,
        critChance: 5,
        luck: 0,
        gold: 0,
        bankGold: 0,
        debt: 0,
        statPoints: 0,
        professions: {
            blacksmith: { level: 0, xp: 0, xpNeeded: 10 }
        },
        skills: {},
        inventory: [],
        equipment: {
            weapon: null,
            armor: null,
            accessories: { ring1: null, ring2: null, necklace: null, bracelet1: null, bracelet2: null, earring1: null, earring2: null }
        },
        vehicles: [],
        mobEncyclopedia: {},
        combatBuffs: { attack: 0, defense: 0, crit: 0, turnsLeft: 0 },
        fishInventory: [],
        equippedTackle: null,
        landPlot: { purchased: false, size: 1, buildings: [] }
    },
    quests: {
        active: [],
        completed: [],
        failed: []
    },
    selectedQuestId: null, // Выбранное задание для отображения на главной странице
    restState: {
        isResting: false,
        restStartTime: null,
        restDuration: 0,
        hpToRestore: 0,
        startHP: 0,
        restInterval: null
    },
    guild: {
        created: false,
        name: '',
        level: 1,
        territoryLevel: 0,
        buildings: {
            hall: { level: 0, npcs: 0 },
            forge: { level: 0, npcs: 0 },
            barracks: { level: 0, npcs: 0 },
            farm: { level: 0, npcs: 0 },
            library: { level: 0, npcs: 0 }
        }
    },
    currentLocation: 'city',
    currentDungeon: null,
    currentDungeonFloor: 0,
    enemy: null,
    autoFight: false,
    fightInterval: null,
    livingNpcs: [],
    chat: { messages: [] },
    admin: {
        loggedIn: false,
        username: ''
    }
};

// Классы персонажей (расширенный список)
const characterClasses = {
    warrior: {
        name: 'Воин',
        icon: '⚔️',
        description: 'Мастер ближнего боя с высокой атакой и защитой. Идеален для фронтальных атак.',
        stats: { maxHP: 120, attack: 15, defense: 8, critChance: 5 },
        skills: {
            powerStrike: { name: 'Мощный удар', description: 'Наносит 150% урона', cooldown: 3, level: 1, maxLevel: 5 },
            shieldBash: { name: 'Удар щитом', description: 'Наносит урон и оглушает врага на 1 ход', cooldown: 5, level: 1, maxLevel: 3 }
        }
    },
    mage: {
        name: 'Маг',
        icon: '🔮',
        description: 'Мастер магии с высоким уроном, но низкой защитой. Использует заклинания для атаки.',
        stats: { maxHP: 80, attack: 20, defense: 3, critChance: 10 },
        skills: {
            fireball: { name: 'Огненный шар', description: 'Наносит 200% магического урона', cooldown: 4, level: 1, maxLevel: 5 },
            heal: { name: 'Лечение', description: 'Восстанавливает 30% HP', cooldown: 6, level: 1, maxLevel: 3 }
        }
    },
    rogue: {
        name: 'Разбойник',
        icon: '🗡️',
        description: 'Быстрый и ловкий боец с высоким шансом критического удара. Специализируется на скрытности.',
        stats: { maxHP: 90, attack: 12, defense: 5, critChance: 20 },
        skills: {
            backstab: { name: 'Удар в спину', description: 'Критический удар с 300% уроном', cooldown: 5, level: 1, maxLevel: 5 },
            dodge: { name: 'Уклонение', description: 'Увеличивает шанс уклонения на 50% на 2 хода', cooldown: 8, level: 1, maxLevel: 3 }
        }
    },
    archer: {
        name: 'Лучник',
        icon: '🏹',
        description: 'Дальнобойный боец с высокой точностью. Атакует на расстоянии.',
        stats: { maxHP: 100, attack: 14, defense: 6, critChance: 15 },
        skills: {
            multiShot: { name: 'Множественный выстрел', description: 'Атакует 2-3 раза подряд', cooldown: 4, level: 1, maxLevel: 5 },
            precisionShot: { name: 'Точный выстрел', description: 'Гарантированный критический удар', cooldown: 6, level: 1, maxLevel: 3 }
        }
    },
    paladin: {
        name: 'Паладин',
        icon: '🛡️',
        description: 'Священный воин, сочетающий мощь и защиту. Может лечить себя и союзников.',
        stats: { maxHP: 130, attack: 12, defense: 10, critChance: 5 },
        skills: {
            holyStrike: { name: 'Священный удар', description: 'Наносит 180% урона и восстанавливает 10% HP', cooldown: 4, level: 1, maxLevel: 5 },
            divineShield: { name: 'Божественный щит', description: 'Увеличивает защиту на 50% на 3 хода', cooldown: 8, level: 1, maxLevel: 3 }
        }
    },
    berserker: {
        name: 'Берсерк',
        icon: '💀',
        description: 'Безумный воин, жертвующий защитой ради огромного урона. Чем меньше HP, тем сильнее.',
        stats: { maxHP: 150, attack: 18, defense: 2, critChance: 15 },
        skills: {
            rage: { name: 'Ярость', description: 'Увеличивает атаку на 100% на 3 хода, но снижает защиту', cooldown: 6, level: 1, maxLevel: 5 },
            bloodlust: { name: 'Кровожадность', description: 'Восстанавливает HP равное 50% нанесенного урона', cooldown: 8, level: 1, maxLevel: 3 }
        }
    },
    assassin: {
        name: 'Убийца',
        icon: '🦂',
        description: 'Мастер скрытности и смертельных ударов. Высокий урон и критический шанс.',
        stats: { maxHP: 85, attack: 16, defense: 4, critChance: 25 },
        skills: {
            shadowStrike: { name: 'Удар тени', description: 'Критический удар с 400% уроном', cooldown: 6, level: 1, maxLevel: 5 },
            vanish: { name: 'Исчезновение', description: 'Уклоняется от следующей атаки и наносит двойной урон', cooldown: 10, level: 1, maxLevel: 3 }
        }
    },
    necromancer: {
        name: 'Некромант',
        icon: '☠️',
        description: 'Маг смерти, призывающий нежить и использующий темную магию.',
        stats: { maxHP: 75, attack: 22, defense: 2, critChance: 8 },
        skills: {
            darkBolt: { name: 'Темная стрела', description: 'Наносит 250% урона и восстанавливает 5% HP', cooldown: 4, level: 1, maxLevel: 5 },
            summonSkeleton: { name: 'Призыв скелета', description: 'Призывает скелета, который атакует врага', cooldown: 12, level: 1, maxLevel: 3 }
        }
    },
    ranger: {
        name: 'Рейнджер',
        icon: '🌲',
        description: 'Охотник, специализирующийся на дальних атаках и выживании в дикой природе.',
        stats: { maxHP: 110, attack: 15, defense: 7, critChance: 18 },
        skills: {
            rapidFire: { name: 'Быстрая стрельба', description: 'Атакует 4 раза подряд', cooldown: 5, level: 1, maxLevel: 5 },
            trap: { name: 'Ловушка', description: 'Оглушает врага на 2 хода', cooldown: 8, level: 1, maxLevel: 3 }
        }
    },
    monk: {
        name: 'Монах',
        icon: '👊',
        description: 'Мастер рукопашного боя, использующий внутреннюю энергию для усиления атак.',
        stats: { maxHP: 105, attack: 13, defense: 9, critChance: 12 },
        skills: {
            comboStrike: { name: 'Комбо-удар', description: 'Наносит 3 удара подряд с увеличивающимся уроном', cooldown: 5, level: 1, maxLevel: 5 },
            meditation: { name: 'Медитация', description: 'Восстанавливает 40% HP и увеличивает атаку на 30%', cooldown: 10, level: 1, maxLevel: 3 }
        }
    },
    druid: {
        name: 'Друид',
        icon: '🌿',
        description: 'Повелитель природы, использующий силы земли и растений для боя и лечения.',
        stats: { maxHP: 100, attack: 14, defense: 6, critChance: 10 },
        skills: {
            natureStrike: { name: 'Удар природы', description: 'Наносит 180% урона и восстанавливает 15% HP', cooldown: 4, level: 1, maxLevel: 5 },
            regeneration: { name: 'Регенерация', description: 'Восстанавливает 10% HP каждый ход в течение 5 ходов', cooldown: 12, level: 1, maxLevel: 3 }
        }
    },
    samurai: {
        name: 'Самурай',
        icon: '⚔️',
        description: 'Мастер меча с идеальной техникой. Баланс между атакой и защитой.',
        stats: { maxHP: 115, attack: 16, defense: 7, critChance: 12 },
        skills: {
            iaiStrike: { name: 'Удар Иай', description: 'Мгновенный удар с 250% уроном', cooldown: 5, level: 1, maxLevel: 5 },
            perfectParry: { name: 'Идеальный парирование', description: 'Блокирует следующую атаку и контратакует', cooldown: 8, level: 1, maxLevel: 3 }
        }
    },
    templar: {
        name: 'Тамплиер',
        icon: '⚜️',
        description: 'Священный рыцарь, защищающий слабых и уничтожающий зло священным огнем.',
        stats: { maxHP: 125, attack: 14, defense: 9, critChance: 8 },
        skills: {
            holyBlade: { name: 'Священный клинок', description: 'Наносит 200% урона нежити и демонам', cooldown: 4, level: 1, maxLevel: 5 },
            blessing: { name: 'Благословение', description: 'Увеличивает все характеристики на 25% на 4 хода', cooldown: 10, level: 1, maxLevel: 3 }
        }
    },
    shadowblade: {
        name: 'Теневой клинок',
        icon: '🌑',
        description: 'Мастер теневой магии и скрытности. Комбинирует магию и ближний бой.',
        stats: { maxHP: 95, attack: 17, defense: 5, critChance: 20 },
        skills: {
            shadowBlade: { name: 'Теневой клинок', description: 'Наносит 220% урона и снижает защиту врага', cooldown: 4, level: 1, maxLevel: 5 },
            shadowStep: { name: 'Теневой шаг', description: 'Телепортируется и наносит критический удар', cooldown: 7, level: 1, maxLevel: 3 }
        }
    },
    bezklass: {
        name: 'Безклассовый',
        icon: '❔',
        description: '★★★★★ Удача. Никто не знает, на что это влияет... (на самом деле влияет). Очень слабый класс: играть сложно.',
        stats: { maxHP: 65, attack: 7, defense: 1, critChance: 3, luck: 10 },
        skills: {
            masterAppraisal: {
                name: 'Мастерская оценка',
                description: 'Пассивно. Невероятно трудно прокачивать. С каждым уровнем помогает находить скрытые свойства предметов.',
                cooldown: 0,
                level: 1,
                maxLevel: 10,
                passive: true,
                xp: 0,
                xpNeeded: 5000
            }
        }
    }
};

// SVG-портреты классов и мобов (data URI). Изображения = рамка + существующая иконка.
function _svg(data) {
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0a0e27"/><stop offset="100%" stop-color="#1a2550"/></linearGradient><linearGradient id="m" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#2a1540"/><stop offset="100%" stop-color="#0d0610"/></linearGradient></defs>' + data + '</svg>');
}
function _svgIcon(icon, bg) {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return _svg('<rect width="64" height="64" fill="url(#' + bg + ')" rx="10"/><text x="32" y="40" text-anchor="middle" font-size="36" font-family="system-ui,Segoe UI Emoji,Apple Color Emoji,sans-serif">' + esc(icon) + '</text>');
}
const classArt = {};
Object.keys(characterClasses).forEach(function (k) {
    classArt[k] = _svgIcon(characterClasses[k].icon, 'g');
});

// Локации города
const cityLocations = {
    weaponShop: {
        name: 'Оружейная лавка',
        icon: '⚔️',
        description: 'Покупка оружия',
        type: 'weaponShop'
    },
    armorerShop: {
        name: 'Лавка Бронника',
        icon: '🛡️',
        description: 'Покупка брони',
        type: 'armorerShop'
    },
    magicShop: {
        name: 'Лавка Волшебника',
        icon: '🔮',
        description: 'Магическое оружие для магов и друидов',
        type: 'magicShop'
    },
    jewelerShop: {
        name: 'Лавка Ювелира',
        icon: '💍',
        description: 'Аксессуары и украшения',
        type: 'jewelerShop'
    },
    grocerShop: {
        name: 'Лавка Бакалейщика',
        icon: '🧺',
        description: 'Продажа ресурсов и прочих товаров',
        type: 'grocerShop'
    },
    potionShop: {
        name: 'Аптека',
        icon: '🧪',
        description: 'Покупка зелий и расходников',
        type: 'shop'
    },
    guild: {
        name: 'Гильдия',
        icon: '🏛️',
        description: 'Присоединиться к гильдии и получить задания',
        type: 'guild'
    },
    residential: {
        name: 'Жилой район',
        icon: '🏘️',
        description: 'Купить дом или комнату',
        type: 'residential'
    },
    port: {
        name: 'Порт',
        icon: '⚓',
        description: 'Купить лодку или корабль',
        type: 'port'
    },
    bank: {
        name: 'Банк',
        icon: '🏦',
        description: 'Хранить деньги или взять кредит',
        type: 'bank'
    },
    blacksmith: {
        name: 'Кузница',
        icon: '⚒️',
        description: 'Профессия кузнеца и раскрытие скрытых свойств',
        type: 'blacksmith'
    },
    dungeon: {
        name: 'Подземелье',
        icon: '🏰',
        description: 'Отправиться на охоту за монстрами',
        type: 'dungeon'
    },
    administration: {
        name: 'Администрация города',
        icon: '🏛️',
        description: 'Купить участок, фермерство, постройки',
        type: 'administration'
    },
    restArea: {
        name: 'Зона отдыха',
        icon: '🛏️',
        description: 'Восстановить здоровье',
        type: 'restArea'
    }
};

// Конфиг построек гильдии
const guildBuildingsConfig = {
    hall: {
        key: 'hall',
        name: 'Главный зал',
        icon: '🏛️',
        maxLevel: 5,
        baseCost: 500,
        buffs: { exp: 0.02 }
    },
    forge: {
        key: 'forge',
        name: 'Кузница гильдии',
        icon: '⚒️',
        maxLevel: 5,
        baseCost: 700,
        buffs: { attack: 0.02 }
    },
    barracks: {
        key: 'barracks',
        name: 'Казармы',
        icon: '🛡️',
        maxLevel: 5,
        baseCost: 600,
        buffs: { defense: 0.02 }
    },
    farm: {
        key: 'farm',
        name: 'Фермы',
        icon: '🌾',
        maxLevel: 5,
        baseCost: 400,
        buffs: { gold: 0.02 }
    },
    library: {
        key: 'library',
        name: 'Библиотека',
        icon: '📚',
        maxLevel: 5,
        baseCost: 650,
        buffs: { crit: 0.01 }
    }
};

// НПС города (простые и дающие задания)
const cityNpcs = {
    weaponShop: [
        { id: 'blacksmith_ragnar', name: 'Кузнец Рагнар', role: 'Мастер оружейной', description: 'Опытный оружейник Эйзергейта. Любит, когда его сталь видит бой.', questTemplateId: 'quest_hunt_goblins_advanced' },
        { id: 'weapon_apprentice', name: 'Подмастерье Берта', role: 'Помощник оружейника', description: 'Затачивает клинки и принимает мелкие заказы.', questTemplateId: null }
    ],
    armorerShop: [
        { id: 'armorer_helga', name: 'Бронник Хельга', role: 'Мастер лавки бронника', description: 'Ковала доспехи для гильдий и странников. Знает всё о лёгкой, средней и тяжёлой броне.', questTemplateId: null },
        { id: 'armorer_apprentice', name: 'Подмастерье Торин', role: 'Помощник бронника', description: 'Учится у Хельги. Принимает заказы на простую починку.', questTemplateId: null }
    ],
    guild: [
        { id: 'guild_master', name: 'Гильдмастер Элира', role: 'Глава гильдии', description: 'Следит за тем, чтобы новички не умирали слишком быстро.', questTemplateId: 'quest_intro_join_guild' },
        { id: 'guild_recruiter', name: 'Вербовщик Марк', role: 'Набор в гильдию', description: 'Рассказывает о бонусах гильдии и нанимает НПС в постройки.', questTemplateId: null }
    ],
    potionShop: [
        { id: 'healer_mira', name: 'Целительница Мира', role: 'Алхимик', description: 'Иногда даёт советы бесплатно, но зелья — никогда.', questTemplateId: null },
        { id: 'potion_apprentice', name: 'Ученик Алхимии Лин', role: 'Помощник аптекаря', description: 'Готовит простые зелья. Мира следит за качеством.', questTemplateId: null }
    ],
    bank: [
        { id: 'banker_orson', name: 'Банкир Орсон', role: 'Старший кассир', description: 'Принимает вклады и выдаёт кредиты. Долг — главный враг.', questTemplateId: null },
        { id: 'bank_clerk', name: 'Клерк Виола', role: 'Консультант', description: 'Объясняет условия хранения и проценты.', questTemplateId: null }
    ],
    port: [
        { id: 'captain_reno', name: 'Капитан Рено', role: 'Владелец причала', description: 'Продаёт лодки и корабли. Сам когда-то плавал за грузами.', questTemplateId: null },
        { id: 'port_worker', name: 'Докер Харви', role: 'Рабочий порта', description: 'Грузит корабли. Много слышит от путешественников.', questTemplateId: null },
        { id: 'npc_fisherman_kasumi', name: 'Рыбак Касуми', role: 'Рыбак', description: 'Продаёт снасти, скупает улов. Знает все места для ловли у Эйзергейта.', questTemplateId: 'quest_fisherman_first_catch' }
    ],
    residential: [
        { id: 'realtor_elda', name: 'Маклер Эльда', role: 'Агент недвижимости', description: 'Продаёт комнаты, квартиры и дома в Эйзергейте.', questTemplateId: null },
        { id: 'caretaker_gorn', name: 'Смотритель Горн', role: 'Управляющий', description: 'Следит за порядком в жилом районе. Знает всех арендаторов.', questTemplateId: null }
    ],
    administration: [
        { id: 'npc_admin_clerk', name: 'Чиновник Вернер', role: 'Регистратор участков', description: 'Оформляет покупку и расширение земельных участков. Выдаёт разрешения на постройки.', questTemplateId: null },
        { id: 'npc_admin_surveyor', name: 'Землемер Хильда', role: 'Землемер', description: 'Помогает с планами построек и пассивными баффами для каждого класса.', questTemplateId: null }
    ],
    magicShop: [
        { id: 'wizard_almar', name: 'Чародей Альмар', role: 'Хозяин лавки волшебника', description: 'Торгует посохами, жезлами и томами заклинаний для магических классов.', questTemplateId: null }
    ],
    jewelerShop: [
        { id: 'jeweler_lyria', name: 'Ювелир Лирия', role: 'Мастер украшений', description: 'Создаёт кольца, ожерелья и серьги с редкими эффектами.', questTemplateId: null }
    ],
    grocerShop: [
        { id: 'grocer_bram', name: 'Бакалейщик Брам', role: 'Скупщик ресурсов', description: 'Покупает травы, руды и прочий хлам. Лишь бы платили Колл.', questTemplateId: null }
    ]
};

// Шаблоны квестов от НПС
const npcQuestTemplates = {
    quest_hunt_goblins_advanced: {
        id: 'hunt_goblins_advanced',
        baseId: 'hunt_goblins_advanced',
        title: 'Охота на гоблинов II',
        description: 'По просьбе кузнеца Рагнара победите ещё 10 гоблинов.',
        detailedDescription: 'Кузнец Рагнар просит вас помочь очистить подземелье от гоблинов. Эти существа мешают добыче руды, необходимой для его работы.',
        instructions: 'Отправьтесь в подземелье на этаж 1-2, где обитают гоблины. Победите 10 гоблинов и вернитесь к Рагнару.',
        type: 'kill',
        targetMobKey: 'goblin',
        required: 10,
        current: 0,
        source: 'Кузнец Рагнар',
        rewards: { gold: 400, xp: 250 },
        cyclical: true,
        resourceRewards: { 'Железная руда': 5 }
    },
    quest_intro_join_guild: {
        id: 'intro_join_guild',
        title: 'Доверие гильдмастера',
        description: 'Выполните одно из охотничьих заданий и вернитесь к гильдмастеру.',
        detailedDescription: 'Гильдмастер Элира хочет убедиться в вашей готовности к приключениям. Выполните любое охотничье задание (убийство монстров) и вернитесь к ней.',
        instructions: 'Возьмите любое задание на убийство монстров у НПС или выполните стартовое задание. После выполнения вернитесь к гильдмастеру.',
        type: 'story',
        required: 0,
        current: 0,
        source: 'Гильдмастер Элира',
        rewards: { gold: 200, xp: 150 }
    },
    quest_rare_merchant_normal: {
        id: 'rare_merchant_delivery',
        baseId: 'rare_merchant_delivery',
        title: 'Торговые дела Каина',
        description: 'Редкий торговец Кайн просит вас победить элитного монстра на любом этаже.',
        detailedDescription: 'Каин собирает редкие материалы от элитных монстров для своих товаров. Победите элитного монстра (они появляются реже обычных, но сильнее).',
        instructions: 'Идите в подземелье. Элитные монстры появляются случайно при сражениях. Победите одного элитного монстра и вернитесь к Каину.',
        type: 'kill',
        targetMobKey: 'goblin_chief',
        required: 1,
        current: 0,
        source: 'Редкий торговец Кайн',
        rewards: { gold: 600, xp: 350 },
        cyclical: true,
        resourceRewards: { 'Редкий кристалл': 2 }
    },
    quest_rare_merchant_hidden: {
        id: 'rare_merchant_hidden',
        title: 'Скрытый заказ Каина',
        description: 'Кайн шепчет о таинственном артефакте. Найдите древнего босса подземелья и победите его несколько раз.',
        type: 'kill',
        targetMobKey: 'floor_boss',
        required: 3,
        current: 0,
        source: 'Редкий торговец Кайн',
        rewards: { gold: 2000, xp: 1500 }
    },
    quest_fisherman_first_catch: {
        id: 'fisherman_first_catch',
        title: 'Первая рыба',
        description: 'Поймайте любую рыбу на берегу и покажите Касуми.',
        type: 'fish',
        required: 1,
        current: 0,
        source: 'Рыбак Касуми',
        rewards: { gold: 80, xp: 50 }
    },
    quest_fisherman_rare: {
        id: 'fisherman_rare',
        title: 'Редкий улов',
        description: 'Поймайте 3 редких рыбы (редкость Rare или выше).',
        type: 'fish_rarity',
        required: 3,
        current: 0,
        fishRarityMin: 'rare',
        source: 'Рыбак Касуми',
        rewards: { gold: 500, xp: 200 }
    }
};

// Рыболовство: локации, снасти, рыбы
const FISHING_SPOTS = {
    shore: { name: 'Берег', nameId: 'spot_shore', requiresVehicle: null },
    reef: { name: 'Рейд', nameId: 'spot_reef', requiresVehicle: 'boat' },
    open_sea: { name: 'Открытое море', nameId: 'spot_open_sea', requiresVehicle: 'ship' }
};

const TACKLE_CONFIG = [
    { id: 'rod_basic', name: 'Простая удочка', icon: '🎣', price: 100, catchBonus: 0, rarityBonus: 0 },
    { id: 'rod_sturdy', name: 'Усиленная удочка', icon: '🪝', price: 400, catchBonus: 5, rarityBonus: 0 },
    { id: 'rod_pro', name: 'Профессиональная удочка', icon: '⚓', price: 1200, catchBonus: 12, rarityBonus: 5 },
    { id: 'rod_master', name: 'Мастерская удочка', icon: '🌟', price: 3500, catchBonus: 20, rarityBonus: 15 }
];

function buildFishDatabase() {
    const r = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const names = [
        'Карась', 'Окунь', 'Щука', 'Плотва', 'Лещ', 'Карп', 'Сазан', 'Судак', 'Сом', 'Линь', 'Голавль', 'Язь', 'Жерех', 'Краснопёрка', 'Уклейка',
        'Треска', 'Сельдь', 'Камбала', 'Скумбрия', 'Минтай', 'Палтус', 'Сайда', 'Пикша', 'Мойва', 'Килька', 'Ставрида', 'Морской окунь', 'Тунец', 'Лосось', 'Форель',
        'Угорь', 'Осётр', 'Стерлядь', 'Белуга', 'Севрюга', 'Кефаль', 'Барабулька', 'Бычок', 'Хек', 'Путассу', 'Тилапия', 'Пангасиус', 'Толстолобик', 'Белый амур', 'Пелядь',
        'Омуль', 'Муксун', 'Чир', 'Сиг', 'Ряпушка', 'Корюшка', 'Налим', 'Ёрш', 'Подкаменщик', 'Гольян', 'Верховка', 'Пескарь', 'Быстрянка', 'Густера', 'Синец'
    ];
    const icons = ['🐟', '🐠', '🐡', '🦈', '🐋', '🦑', '🦐', '🦞', '🦀', '🐙'];
    const spotLists = { shore: ['shore'], reef: ['shore', 'reef'], open_sea: ['shore', 'reef', 'open_sea'] };
    const out = [];
    const rarities = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    const weights = { common: 60, uncommon: 25, rare: 10, epic: 4, legendary: 1 };
    let id = 0;
    const used = new Set();
    for (let i = 0; i < 105; i++) {
        let name = names[i % names.length];
        if (i >= names.length) name = name + ' ' + (Math.floor(i / names.length) + 1);
        const icon = icons[i % icons.length];
        const ri = Math.min(rarities.length - 1, Math.floor(Math.pow(Math.random(), 1.8) * (rarities.length)));
        const rarity = rarities[ri];
        const basePrice = [8, 25, 80, 250, 800][ri] + Math.floor(Math.random() * 20);
        const spotKey = r(Object.keys(spotLists));
        const spots = spotLists[spotKey];
        const weight = weights[rarity] + Math.floor(Math.random() * 15);
        const key = 'fish_' + (id++);
        out.push({ id: key, name, icon, rarity, basePrice, weight, spots });
    }
    return out;
}
const FISH_DATABASE = buildFishDatabase();

// Участок и постройки (Администрация)
const FARM_PLOT = {
    initialPrice: 3000,
    expandPricePerTile: 800,
    maxSize: 10
};

const FARM_BUILDINGS = {
    well: { key: 'well', name: 'Колодец', icon: '🪣', cost: 500, buff: { maxHP: 20 }, classRestriction: null },
    shed: { key: 'shed', name: 'Сарай', icon: '🏚️', cost: 600, buff: { gold: 0.02 }, classRestriction: null },
    shrine: { key: 'shrine', name: 'Святилище', icon: '⛩️', cost: 1000, buff: { defense: 0.03 }, classRestriction: 'paladin' },
    tower: { key: 'tower', name: 'Башня мага', icon: '🗼', cost: 1000, buff: { attack: 0.03 }, classRestriction: 'mage' },
    hideout: { key: 'hideout', name: 'Укрытие', icon: '🕳️', cost: 1000, buff: { crit: 0.02 }, classRestriction: 'rogue' },
    range: { key: 'range', name: 'Стрельбище', icon: '🎯', cost: 1000, buff: { attack: 0.02, crit: 0.01 }, classRestriction: 'archer' },
    altar: { key: 'altar', name: 'Алтарь тьмы', icon: '☠️', cost: 1000, buff: { attack: 0.03 }, classRestriction: 'necromancer' },
    dojo: { key: 'dojo', name: 'Додзё', icon: '🥋', cost: 1000, buff: { attack: 0.02, defense: 0.01 }, classRestriction: 'monk' },
    grove: { key: 'grove', name: 'Роща', icon: '🌳', cost: 1000, buff: { maxHP: 30, defense: 0.01 }, classRestriction: 'druid' },
    forge_p: { key: 'forge_p', name: 'Кузня воина', icon: '⚒️', cost: 1000, buff: { attack: 0.03 }, classRestriction: 'warrior' },
    rage_pit: { key: 'rage_pit', name: 'Яма ярости', icon: '💀', cost: 1000, buff: { attack: 0.04 }, classRestriction: 'berserker' }
};

// Локации подземелья
const dungeonFloors = [
    {
        id: 1,
        name: 'Вход в подземелье',
        icon: '🚪',
        minLevel: 1,
        description: 'Первые шаги в темноте подземелья',
        mechanics: 'Обычные мобы, простой лут',
        mobs: ['goblin', 'skeleton'],
        eliteMobs: ['goblin_chief'],
        boss: null
    },
    {
        id: 2,
        name: 'Пещеры гоблинов',
        icon: '🕳️',
        minLevel: 3,
        description: 'Лабиринт туннелей, кишащий гоблинами',
        mechanics: 'Многочисленные враги, узкие проходы',
        mobs: ['goblin', 'goblin_warrior'],
        eliteMobs: ['goblin_shaman'],
        boss: null
    },
    {
        id: 3,
        name: 'Костяные катакомбы',
        icon: '💀',
        minLevel: 5,
        description: 'Мрачные коридоры, заполненные нежитью',
        mechanics: 'Нежить восстанавливает HP, требуется святое оружие',
        mobs: ['skeleton', 'zombie'],
        eliteMobs: ['skeleton_mage'],
        boss: null
    },
    {
        id: 4,
        name: 'Логово орков',
        icon: '🏕️',
        minLevel: 7,
        description: 'Лагерь орков с укреплениями',
        mechanics: 'Орки вызывают подкрепление',
        mobs: ['orc', 'orc_warrior'],
        eliteMobs: ['orc_shaman'],
        boss: null
    },
    {
        id: 5,
        name: 'Лес теней',
        icon: '🌲',
        minLevel: 10,
        description: 'Зачарованный лес с опасными существами',
        mechanics: 'Враги скрываются в тенях, случайные эффекты',
        mobs: ['shadow_wolf', 'dark_elf'],
        eliteMobs: ['shadow_stalker'],
        boss: null
    },
    {
        id: 6,
        name: 'Лава пещеры',
        icon: '🌋',
        minLevel: 13,
        description: 'Раскаленные пещеры с огненными монстрами',
        mechanics: 'Урон от лавы каждый ход, огненные атаки',
        mobs: ['fire_elemental', 'lava_golem'],
        eliteMobs: ['fire_demon'],
        boss: null
    },
    {
        id: 7,
        name: 'Ледяные глубины',
        icon: '❄️',
        minLevel: 16,
        description: 'Замороженные пещеры с ледяными монстрами',
        mechanics: 'Замедление, ледяные щиты',
        mobs: ['ice_elemental', 'frost_troll'],
        eliteMobs: ['ice_lich'],
        boss: null
    },
    {
        id: 8,
        name: 'Храм тьмы',
        icon: '⛩️',
        minLevel: 20,
        description: 'Древний храм, наполненный темной магией',
        mechanics: 'Проклятия, темная магия',
        mobs: ['dark_priest', 'shadow_demon'],
        eliteMobs: ['dark_knight'],
        boss: null
    },
    {
        id: 9,
        name: 'Драконье логово',
        icon: '🐉',
        minLevel: 25,
        description: 'Обитель драконов и их слуг',
        mechanics: 'Мощные драконы, огненное дыхание',
        mobs: ['dragon_whelp', 'drake'],
        eliteMobs: ['ancient_dragon'],
        boss: null
    },
    {
        id: 10,
        name: 'Тронный зал',
        icon: '👑',
        minLevel: 30,
        description: 'Финальный зал с боссом подземелья',
        mechanics: 'Только босс, уникальные механики',
        mobs: [],
        eliteMobs: [],
        boss: 'floor_boss'
    }
];

// База данных мобов
const mobDatabase = {
    // Обычные мобы
    goblin: {
        name: 'Гоблин',
        icon: '👹',
        type: 'normal',
        baseHP: 50,
        baseAttack: 5,
        baseDefense: 2,
        goldReward: 10,
        xpReward: 25,
        loot: [
            { item: 'goblin_ear', rarity: 'common', chance: 50 },
            { item: 'rusty_sword', rarity: 'common', chance: 30 }
        ]
    },
    skeleton: {
        name: 'Скелет',
        icon: '💀',
        type: 'normal',
        baseHP: 60,
        baseAttack: 6,
        baseDefense: 3,
        goldReward: 15,
        xpReward: 30,
        loot: [
            { item: 'bone', rarity: 'common', chance: 60 },
            { item: 'skeleton_sword', rarity: 'uncommon', chance: 20 }
        ]
    },
    zombie: {
        name: 'Зомби',
        icon: '🧟',
        type: 'normal',
        baseHP: 80,
        baseAttack: 7,
        baseDefense: 2,
        goldReward: 20,
        xpReward: 35,
        loot: [
            { item: 'rotten_flesh', rarity: 'common', chance: 70 },
            { item: 'zombie_heart', rarity: 'uncommon', chance: 15 }
        ]
    },
    orc: {
        name: 'Орк',
        icon: '👺',
        type: 'normal',
        baseHP: 100,
        baseAttack: 10,
        baseDefense: 5,
        goldReward: 30,
        xpReward: 50,
        loot: [
            { item: 'orc_tusk', rarity: 'common', chance: 50 },
            { item: 'orc_axe', rarity: 'uncommon', chance: 25 }
        ]
    },
    shadow_wolf: {
        name: 'Теневой волк',
        icon: '🐺',
        type: 'normal',
        baseHP: 90,
        baseAttack: 12,
        baseDefense: 4,
        goldReward: 35,
        xpReward: 55,
        loot: [
            { item: 'shadow_fang', rarity: 'uncommon', chance: 40 },
            { item: 'shadow_pelt', rarity: 'rare', chance: 10 }
        ]
    },
    fire_elemental: {
        name: 'Огненный элементаль',
        icon: '🔥',
        type: 'normal',
        baseHP: 120,
        baseAttack: 15,
        baseDefense: 3,
        goldReward: 50,
        xpReward: 70,
        loot: [
            { item: 'fire_crystal', rarity: 'uncommon', chance: 45 },
            { item: 'flame_essence', rarity: 'rare', chance: 15 }
        ]
    },
    ice_elemental: {
        name: 'Ледяной элементаль',
        icon: '❄️',
        type: 'normal',
        baseHP: 130,
        baseAttack: 14,
        baseDefense: 6,
        goldReward: 55,
        xpReward: 75,
        loot: [
            { item: 'ice_crystal', rarity: 'uncommon', chance: 45 },
            { item: 'frost_essence', rarity: 'rare', chance: 15 }
        ]
    },
    dark_priest: {
        name: 'Темный жрец',
        icon: '👤',
        type: 'normal',
        baseHP: 100,
        baseAttack: 18,
        baseDefense: 4,
        goldReward: 60,
        xpReward: 80,
        loot: [
            { item: 'dark_orb', rarity: 'rare', chance: 30 },
            { item: 'cursed_tome', rarity: 'epic', chance: 5 }
        ]
    },
    dragon_whelp: {
        name: 'Дракончик',
        icon: '🐲',
        type: 'normal',
        baseHP: 150,
        baseAttack: 20,
        baseDefense: 8,
        goldReward: 80,
        xpReward: 100,
        loot: [
            { item: 'dragon_scale', rarity: 'rare', chance: 40 },
            { item: 'dragon_fang', rarity: 'epic', chance: 10 }
        ]
    },
    goblin_warrior: {
        name: 'Гоблин-воин',
        icon: '👹',
        type: 'normal',
        baseHP: 70,
        baseAttack: 8,
        baseDefense: 4,
        goldReward: 25,
        xpReward: 40,
        loot: [
            { item: 'goblin_ear', rarity: 'common', chance: 60 },
            { item: 'goblin_sword', rarity: 'uncommon', chance: 25 }
        ]
    },
    zombie: {
        name: 'Зомби',
        icon: '🧟',
        type: 'normal',
        baseHP: 80,
        baseAttack: 7,
        baseDefense: 2,
        goldReward: 20,
        xpReward: 35,
        loot: [
            { item: 'rotten_flesh', rarity: 'common', chance: 70 },
            { item: 'zombie_heart', rarity: 'uncommon', chance: 15 }
        ]
    },
    orc_warrior: {
        name: 'Орк-воин',
        icon: '👺',
        type: 'normal',
        baseHP: 120,
        baseAttack: 12,
        baseDefense: 7,
        goldReward: 40,
        xpReward: 60,
        loot: [
            { item: 'orc_tusk', rarity: 'common', chance: 60 },
            { item: 'orc_axe', rarity: 'uncommon', chance: 30 }
        ]
    },
    dark_elf: {
        name: 'Темный эльф',
        icon: '🧝',
        type: 'normal',
        baseHP: 95,
        baseAttack: 16,
        baseDefense: 5,
        goldReward: 45,
        xpReward: 65,
        loot: [
            { item: 'dark_elf_bow', rarity: 'rare', chance: 25 },
            { item: 'shadow_arrow', rarity: 'uncommon', chance: 40 }
        ]
    },
    lava_golem: {
        name: 'Лавовый голем',
        icon: '🤖',
        type: 'normal',
        baseHP: 140,
        baseAttack: 18,
        baseDefense: 10,
        goldReward: 60,
        xpReward: 85,
        loot: [
            { item: 'lava_core', rarity: 'rare', chance: 35 },
            { item: 'molten_rock', rarity: 'uncommon', chance: 50 }
        ]
    },
    frost_troll: {
        name: 'Ледяной тролль',
        icon: '🧌',
        type: 'normal',
        baseHP: 160,
        baseAttack: 16,
        baseDefense: 12,
        goldReward: 70,
        xpReward: 95,
        loot: [
            { item: 'frost_core', rarity: 'rare', chance: 35 },
            { item: 'ice_shard', rarity: 'uncommon', chance: 50 }
        ]
    },
    shadow_demon: {
        name: 'Теневой демон',
        icon: '😈',
        type: 'normal',
        baseHP: 110,
        baseAttack: 22,
        baseDefense: 6,
        goldReward: 80,
        xpReward: 110,
        loot: [
            { item: 'demon_essence', rarity: 'epic', chance: 20 },
            { item: 'shadow_claw', rarity: 'rare', chance: 40 }
        ]
    },
    drake: {
        name: 'Дрейк',
        icon: '🐉',
        type: 'normal',
        baseHP: 180,
        baseAttack: 25,
        baseDefense: 10,
        goldReward: 100,
        xpReward: 130,
        loot: [
            { item: 'drake_scale', rarity: 'rare', chance: 45 },
            { item: 'drake_fang', rarity: 'epic', chance: 15 }
        ]
    },
    // Элитные мобы
    goblin_chief: {
        name: 'Вождь гоблинов',
        icon: '👹',
        type: 'elite',
        baseHP: 200,
        baseAttack: 15,
        baseDefense: 8,
        goldReward: 100,
        xpReward: 150,
        loot: [
            { item: 'chieftain_crown', rarity: 'rare', chance: 30 },
            { item: 'goblin_king_sword', rarity: 'epic', chance: 10 }
        ]
    },
    goblin_shaman: {
        name: 'Гоблин-шаман',
        icon: '👹',
        type: 'elite',
        baseHP: 150,
        baseAttack: 20,
        baseDefense: 5,
        goldReward: 90,
        xpReward: 140,
        loot: [
            { item: 'shaman_staff', rarity: 'rare', chance: 35 },
            { item: 'tribal_mask', rarity: 'epic', chance: 12 }
        ]
    },
    skeleton_mage: {
        name: 'Скелет-маг',
        icon: '💀',
        type: 'elite',
        baseHP: 180,
        baseAttack: 25,
        baseDefense: 5,
        goldReward: 120,
        xpReward: 180,
        loot: [
            { item: 'bone_staff', rarity: 'rare', chance: 35 },
            { item: 'necromancer_robe', rarity: 'epic', chance: 12 }
        ]
    },
    orc_shaman: {
        name: 'Орк-шаман',
        icon: '👺',
        type: 'elite',
        baseHP: 250,
        baseAttack: 22,
        baseDefense: 10,
        goldReward: 150,
        xpReward: 220,
        loot: [
            { item: 'shaman_totem', rarity: 'rare', chance: 30 },
            { item: 'war_chief_axe', rarity: 'epic', chance: 15 }
        ]
    },
    shadow_stalker: {
        name: 'Теневой преследователь',
        icon: '🌑',
        type: 'elite',
        baseHP: 220,
        baseAttack: 28,
        baseDefense: 8,
        goldReward: 180,
        xpReward: 250,
        loot: [
            { item: 'shadow_blade', rarity: 'epic', chance: 25 },
            { item: 'cloak_of_shadows', rarity: 'epic', chance: 20 }
        ]
    },
    fire_demon: {
        name: 'Огненный демон',
        icon: '🔥',
        type: 'elite',
        baseHP: 300,
        baseAttack: 35,
        baseDefense: 12,
        goldReward: 250,
        xpReward: 350,
        loot: [
            { item: 'demon_heart', rarity: 'epic', chance: 30 },
            { item: 'flame_blade', rarity: 'legendary', chance: 10 }
        ]
    },
    ice_lich: {
        name: 'Ледяной лич',
        icon: '❄️',
        type: 'elite',
        baseHP: 320,
        baseAttack: 32,
        baseDefense: 15,
        goldReward: 280,
        xpReward: 400,
        loot: [
            { item: 'lich_phylactery', rarity: 'epic', chance: 30 },
            { item: 'frost_staff', rarity: 'legendary', chance: 12 }
        ]
    },
    dark_knight: {
        name: 'Темный рыцарь',
        icon: '⚔️',
        type: 'elite',
        baseHP: 400,
        baseAttack: 40,
        baseDefense: 20,
        goldReward: 350,
        xpReward: 500,
        loot: [
            { item: 'dark_armor', rarity: 'legendary', chance: 25 },
            { item: 'cursed_sword', rarity: 'legendary', chance: 15 }
        ]
    },
    ancient_dragon: {
        name: 'Древний дракон',
        icon: '🐉',
        type: 'elite',
        baseHP: 500,
        baseAttack: 50,
        baseDefense: 20,
        goldReward: 500,
        xpReward: 1000,
        loot: [
            { item: 'dragon_heart', rarity: 'legendary', chance: 20 },
            { item: 'dragon_armor', rarity: 'mythic', chance: 5 }
        ]
    },
    // Боссы
    floor_boss: {
        name: 'Повелитель подземелья',
        icon: '👑',
        type: 'boss',
        baseHP: 2000,
        hpBars: 4,
        baseAttack: 60,
        baseDefense: 25,
        goldReward: 2000,
        xpReward: 5000,
        mechanics: 'Фазы боя, мощные атаки, призыв помощников',
        loot: [
            { item: 'boss_crown', rarity: 'legendary', chance: 30 },
            { item: 'boss_sword', rarity: 'mythic', chance: 15 },
            { item: 'divine_essence', rarity: 'divine', chance: 5 },
            { item: 'boss_armor', rarity: 'legendary', chance: 25 },
            { item: 'boss_accessory', rarity: 'mythic', chance: 10 }
        ]
    }
};

const mobArt = {};
Object.keys(mobDatabase).forEach(function (k) {
    mobArt[k] = _svgIcon(mobDatabase[k].icon, 'm');
});

// Живые НПС: имена в японском стиле (русская транслитерация)
const NPCS_JAPANESE_NAMES = [
    'Ямамото', 'Танака', 'Сузуки', 'Сато', 'Ватанабэ', 'Такахаси', 'Ито', 'Кобаяси',
    'Ямада', 'Накамура', 'Ёсида', 'Сайто', 'Уэда', 'Мураками', 'Окада', 'Фудзита',
    'Мацумото', 'Иноуэ', 'Хаяси', 'Ёко', 'Акира', 'Хикари', 'Юки', 'Сакура', 'Рэн',
    'Кэнта', 'Юто', 'Харука', 'Миюки', 'Кадзуки', 'Рюноскэ', 'Сёта', 'Нанами'
];

// Классы для живых НПС (без безклассового)
const LIVING_NPC_CLASS_KEYS = ['warrior', 'mage', 'rogue', 'archer', 'paladin', 'berserker', 'assassin', 'necromancer', 'ranger', 'monk', 'druid', 'samurai', 'templar', 'shadowblade'];

// Знания НПС: темы -> фразы для ответа игроку (расширенные, более 1000 диалогов)
const KNOWLEDGE_REPLIES = {
    подземелье: ['Подземелье — через город. Спускайся вниз по этажам. Чем глубже, тем сильнее мобы.', 'Этажи подземелья открываются по уровню. Каждый этаж — новые мобы и лут.', 'Начинай с первого этажа. Не лезь глубже, чем можешь.', 'Подземелье — это путь к силе. Иди глубже постепенно.', 'Каждый этаж сложнее предыдущего. Будь готов.', 'В подземелье можно найти всё: оружие, опыт, Колл.', 'Подземелье — сердце Эйзергейта. Там вся жизнь.', 'Этажи открываются с уровнем. Прокачивайся и иди дальше.', 'Подземелье опасно, но выгодно. Риск оправдан.', 'Начни с первого этажа. Осваивайся постепенно.'],
    мобы: ['Мобов бьют в подземелье. Обычные, элитные и боссы. Элита крепче, боссы — самые сильные.', 'У каждого моба свой дроп. Смотри энциклопедию в гильдии.', 'Мобы становятся сильнее с каждым этажом. Будь осторожен.', 'Элитные мобы редкие, но дают хороший лут.', 'Боссы самые сильные. Нужна команда или отличная экипировка.', 'Каждый моб — источник опыта и Колл. Фарми их.', 'Мобы разные. У каждого своя тактика.', 'Элита даёт редкий лут. Стоит рисковать.', 'Боссы — это вызов. Но награда велика.', 'Мобы — основа фарма. Убивай их постоянно.'],
    гильдия: ['Гильдия в городе. Там задания, прокачка зданий и найм НПС.', 'В гильдии дают квесты на мобов и сюжет. Заходи — гильдмастер подскажет.', 'Гильдия — центр жизни авантюриста. Там всегда работа.', 'Квесты от гильдии выгодные. Выполняй их регулярно.', 'Гильдмастер знает всё. Спроси у него.', 'Гильдия объединяет авантюристов. Хорошее место.', 'Квесты дают опыт и Колл. Бери их постоянно.', 'В гильдии можно найти помощь и советы.', 'Гильдия — это возможности. Используй их.', 'Квесты гильдии интересные. Всегда что-то новое.'],
    оружие: ['Оружие и броню покупают в оружейной или дропают с мобов.', 'Экипировка даёт атаку и защиту. Чем реже — тем сильнее.', 'Оружейная в городе. Там можно купить хорошее оружие.', 'Лучшее оружие дропается с боссов. Фарми их.', 'Экипировка важна. Без неё не выжить в подземелье.', 'Оружие можно купить или дропнуть. Дроп дешевле.', 'Хорошая экипировка — залог успеха. Инвестируй в неё.', 'Оружейная дорогая, но надёжная. Дроп дешевле, но случайный.', 'Экипировка решает всё. Улучшай её постоянно.', 'Оружие — это сила. Без него ты слаб.'],
    зелья: ['Зелья в аптеке. Восстанавливают HP, есть бафы на опыт.', 'Целительница в аптеке продаёт зелья. Держи запас перед подземельем.', 'Зелья дорогие, но необходимые. Без них не выжить.', 'Аптека в городе. Там можно купить все зелья.', 'Зелья здоровья важны. Всегда носи запас.', 'Целительница берёт дорого, но качество хорошее.', 'Зелья — это жизнь. Не экономь на них.', 'Без зелий в подземелье делать нечего. Запасайся.', 'Зелья помогают выжить. Инвестируй в них.', 'Аптека — спасение. Всегда там закупаюсь.'],
    квесты: ['Квесты берут у НПС в городе и в подземелье. Награда — Колл и опыт.', 'Выполняй квесты — дают много опыта и Колл. Некоторые скрытые.', 'Квесты — отличный способ прокачаться. Бери их постоянно.', 'Гильдмастер даёт квесты. Выполняй их для наград.', 'Квесты интересные. Всегда что-то новое.', 'Квесты дают цель. Это мотивирует.', 'Выполняй квесты регулярно. Это выгодно.', 'Квесты помогают прокачаться быстрее.', 'Квесты — это возможности. Используй их.', 'Бери квесты у всех НПС. Все полезны.'],
    город: ['Эфирные врата (Эйзергейт) — оружейная, аптека, гильдия, жилой район, порт, банк.', 'В городе всё для старта: оружие, зелья, гильдия, банк.', 'Город — центр жизни. Всё здесь есть.', 'Эйзергейт удобный. Всё под рукой.', 'В городе можно отдохнуть и подготовиться.', 'Город безопасный. Здесь можно расслабиться.', 'Эйзергейт — дом авантюристов.', 'В городе всё необходимое. Не нужно никуда ехать.', 'Город развивается. Постоянно что-то новое.', 'Эйзергейт — идеальное место для авантюриста.'],
    порт: ['В порту покупают лодки и корабли. Нужны для поездок и событий.', 'Порт — транспорт. Дорого, но удобно.', 'В порту можно уплыть в другие места.', 'Порт далёкий, но интересный.', 'Корабли в порту дорогие. Но для дальних поездок нужны.', 'Порт — место торговли. Там можно найти редкие товары.', 'В порту всегда что-то происходит.', 'Порт интересный. Стоит посетить.', 'Корабли надёжные, но дорогие.', 'Порт — это возможности. Используй их.'],
    банк: ['В банке хранят Колл. Не теряется при смерти.', 'Банк даёт место под Колл и проценты. Иди в банк — подскажут.', 'Банк надёжный. Храни там свои сбережения.', 'Банк даёт проценты. Маленькие, но лучше, чем ничего.', 'Деньги в банке безопасны. Не потеряешь.', 'Банк — хорошее место для хранения.', 'Храни в банке то, что не нужно сейчас.', 'Банк помогает сохранить заработанное.', 'Деньги в банке работают. Проценты капают.', 'Банк — это безопасность. Важно для авантюриста.'],
    экипировка: ['Экипировка: оружие, броня, аксессуар. Надевай в персонаже, вкладка экипировка.', 'Можно экипировать только по одному предмету в слот. Дроп и магазины.', 'Экипировка важна. Улучшай её постоянно.', 'Хорошая экипировка — залог успеха.', 'Экипировка решает всё. Инвестируй в неё.', 'Без хорошей экипировки не выжить.', 'Экипировка даёт силу. Без неё ты слаб.', 'Улучшай экипировку постоянно. Это важно.', 'Экипировка дорогая, но необходимая.', 'Хорошая экипировка стоит того.'],
    уровень: ['Уровень растёт от опыта. Опыт — с мобов и квестов.', 'Прокачка: опыт -> уровень -> очки характеристик. Вкладывай в статы.', 'Уровни открывают новые возможности.', 'Прокачивайся постоянно. Это важно.', 'С каждым уровнем становишься сильнее.', 'Уровни дают очки характеристик. Используй их.', 'Прокачка долгая, но интересная.', 'Уровни открывают этажи. Это мотивация.', 'Каждый уровень — достижение.', 'Прокачивайся и становись сильнее.'],
    навыки: ['Навыки зависят от класса. Прокачиваются в бою и квестами.', 'У каждого класса свои скиллы. Смотри вкладку навыки у персонажа.', 'Навыки важны в бою. Используй их.', 'Прокачивай навыки постоянно. Они растут с использованием.', 'Навыки делают разницу в бою.', 'У каждого класса уникальные навыки.', 'Используй навыки в бою. Они становятся сильнее.', 'Навыки — это сила. Развивай их.', 'Прокачивай навыки регулярно. Это важно.', 'Навыки помогают выжить. Не забывай о них.']
};

// Короткие истории/сюжеты НПС (для чата и описаний)
const NPC_STORY_TEMPLATES = [
    'Пришёл в Эйзергейт из порта — хотел ближе к подземелью.',
    'Раньше работал в гильдии курьером. Ушёл в фарм — выгоднее.',
    'Потерял напарника в подземелье. Теперь солитю.',
    'Прибыл с востока. Эфирные врата — самый живой город.',
    'Ищу родственника, который ушёл в подземелье и пропал.',
    'Накопил на первый мифрил. Мечта — дойти до босса.',
    'Служил в охране гильдии. Устал — теперь только охота.',
    'Прибыл недавно. Осваиваю этажи по одному.',
    'Торговал в порту. Перебрался — здесь больше лута.',
    'Был целителем. Переквалифицировался: урон важнее.',
    'Пришёл за легендой о сокровищах в нижних этажах.',
    'Семья в другом городе. Зарабатываю здесь, высылаю Колл.',
    'Бежал от долгов. В подземелье быстрее всего подняться.',
    'Изучаю мобов — хочу писать энциклопедию.'
];

// Диалоги НПС друг с другом (инициатор -> ответ) - более 200 диалогов
const NPC_NPC_DIALOGUES = [
    { q: 'Кто-нибудь бывал на третьем этаже?', a: 'Да, там нежить. Будь готов к скелетам и зомби.' },
    { q: 'Какой этаж сейчас проходишь?', a: 'Застрял на четвёртом. Орки больно бьют.' },
    { q: 'Слышал, на пятом этаже босс.', a: 'Да, дракон. Без команды не справиться.' },
    { q: 'Первый этаж слишком лёгкий уже.', a: 'Переходи на второй. Гоблины дают больше опыта.' },
    { q: 'На каком этаже лучше фармить?', a: 'Там, где можешь быстро убивать. Скорость важнее.' },
    { q: 'Спускался глубже десятого?', a: 'Нет, пока не готов. Там адские мобы.' },
    { q: 'Этажи открываются по уровню?', a: 'Да, каждый новый уровень открывает этаж.' },
    { q: 'В подземелье сегодня был?', a: 'Да, фармил на втором. Хороший дроп.' },
    { q: 'Какой самый глубокий этаж ты прошёл?', a: 'Шестой. Дальше страшно одному.' },
    { q: 'Подземелье становится сложнее?', a: 'С каждым этажом. Но и лут лучше.' },
    { q: 'Элитного видел вчера — еле одолел.', a: 'Элита даёт хороший лут. Стоит рисковать.' },
    { q: 'Какого моба сложнее всего убить?', a: 'Боссы. Но они дают легендарный лут.' },
    { q: 'Гоблины на первом этаже слабые.', a: 'Для новичков нормально. Прокачивайся дальше.' },
    { q: 'Орки на четвёртом этаже крепкие.', a: 'Да, нужна хорошая броня и зелья.' },
    { q: 'Видел дракона на пятом?', a: 'Только издалека. Без команды не подходи.' },
    { q: 'Элитные мобы часто спавнятся?', a: 'Редко. Но когда появляются — хороший шанс на лут.' },
    { q: 'Какой моб даёт больше всего Колл?', a: 'Боссы. Но их сложно убить.' },
    { q: 'Мобы становятся сильнее с этажами?', a: 'Конечно. Каждый этаж — новые враги.' },
    { q: 'Сколько мобов нужно убить для уровня?', a: 'Зависит от этажа. Чем глубже — тем быстрее.' },
    { q: 'Какой моб тебе больше всего нравится?', a: 'Те, что дают хороший дроп. Всё остальное не важно.' },
    { q: 'Новое оружие выпало с босса.', a: 'Повезло. Я пока только мусор с гоблинов таскаю.' },
    { q: 'Продал лишний лут — наскреб на мифриловый меч.', a: 'Круто. Удачи на нижних этажах.' },
    { q: 'Где лучше покупать оружие?', a: 'В оружейной, но дорого. Лучше дропать с мобов.' },
    { q: 'Какое оружие самое сильное?', a: 'Легендарное. Но его только с боссов дропают.' },
    { q: 'Нужна новая броня. Где искать?', a: 'В оружейной или дроп с элитных мобов.' },
    { q: 'Оружейная подняла цены. Бронник тоже.', a: 'Инфляция. Фарми Колл в подземелье — единственный способ.' },
    { q: 'Экипировка сильно влияет на бой?', a: 'Очень. Без хорошей экипировки не пройдёшь дальше.' },
    { q: 'Какой предмет самый ценный?', a: 'Легендарные. Их продают за огромные суммы.' },
    { q: 'Где можно найти редкое оружие?', a: 'С боссов или элитных мобов. Редко, но бывает.' },
    { q: 'Нужно улучшить экипировку.', a: 'Иди в подземелье. Там всё найдёшь.' },
    { q: 'Скоро снова в подземелье. Надо пополнить зелья.', a: 'Аптека всегда под рукой. Целительница берёт дорого, но выбора нет.' },
    { q: 'Зелья здоровья дорогие.', a: 'Да, но без них в подземелье не выжить.' },
    { q: 'Где покупать зелья?', a: 'В аптеке у целительницы. Единственное место.' },
    { q: 'Зелья опыта помогают?', a: 'Да, но дорогие. Лучше просто фармить.' },
    { q: 'Сколько зелий брать в подземелье?', a: 'Зависит от этажа. Чем глубже — тем больше.' },
    { q: 'Целительница всегда берёт дорого.', a: 'Монополия. Но альтернативы нет.' },
    { q: 'Зелья можно где-то дропнуть?', a: 'Редко. Проще купить в аптеке.' },
    { q: 'Нужно восстановить HP перед боем.', a: 'Иди в аптеку. Целительница поможет.' },
    { q: 'Зелья заканчиваются быстро.', a: 'Бери больше. В подземелье всё пригодится.' },
    { q: 'Какое зелье самое полезное?', a: 'Здоровья. Без него никуда.' },
    { q: 'Гильдия опять ищет людей на квесты.', a: 'Квесты щедрые. Бери у гильдмастера — Колл и опыт.' },
    { q: 'В гильдии был сегодня?', a: 'Да, взял квест на убийство орков.' },
    { q: 'Квесты дают много опыта?', a: 'Да, особенно сюжетные. Выполняй их.' },
    { q: 'Гильдмастер всегда даёт задания.', a: 'Это его работа. Бери, что можешь выполнить.' },
    { q: 'Какой квест самый выгодный?', a: 'На боссов. Но сложно выполнить.' },
    { q: 'Гильдия помогает новичкам?', a: 'Да, там можно взять простые квесты.' },
    { q: 'Квесты на элитных мобов сложные.', a: 'Но награда того стоит. Пробуй.' },
    { q: 'Где находится гильдия?', a: 'В центре города. Не пропустишь.' },
    { q: 'Нужно вступить в гильдию?', a: 'Не обязательно, но квесты выгодные.' },
    { q: 'Гильдмастер строгий?', a: 'Нормальный. Главное — выполнять задания.' },
    { q: 'В банк заходил?', a: 'Да, часть Колл там держу. На всякий случай.' },
    { q: 'Банк даёт проценты?', a: 'Да, но маленькие. Лучше инвестировать в экипировку.' },
    { q: 'Где хранить Колл?', a: 'В банке безопасно. Не потеряешь при смерти.' },
    { q: 'Сколько Колл нужно для хорошей экипировки?', a: 'Много. Фарми в подземелье.' },
    { q: 'Банк надёжный?', a: 'Да, там хранят все. Никто не терял.' },
    { q: 'Как быстро заработать Колл?', a: 'Фармить в подземелье. Чем глубже — тем больше.' },
    { q: 'Банк берёт комиссию?', a: 'Нет, только проценты даёт.' },
    { q: 'Где лучше хранить деньги?', a: 'В банке. Безопасно и с процентами.' },
    { q: 'Нужно накопить на оружие.', a: 'Иди в подземелье. Там быстро заработаешь.' },
    { q: 'Колл быстро тратится.', a: 'Да, но и зарабатывается быстро в подземелье.' },
    { q: 'Раньше торговал в порту, пока не перебрался в Эйзергейт.', a: 'Эфирные врата — центр. Здесь и гильдия, и подземелье под боком.' },
    { q: 'Как думаешь, что за врата в названии города?', a: 'Говорят, раньше тут был портал. Теперь просто имя.' },
    { q: 'Город большой?', a: 'Средний. Всё нужное рядом.' },
    { q: 'Где в городе лучше жить?', a: 'В жилом районе. Там спокойно.' },
    { q: 'Порт далеко от центра?', a: 'Не очень. Можно дойти пешком.' },
    { q: 'В городе много НПС?', a: 'Достаточно. Все заняты своими делами.' },
    { q: 'Город безопасный?', a: 'Да, в городе не нападают. Только в подземелье.' },
    { q: 'Где можно отдохнуть?', a: 'В жилом районе или в таверне.' },
    { q: 'Город развивается?', a: 'Да, постоянно что-то строится.' },
    { q: 'Эйзергейт — хороший город?', a: 'Лучший для авантюристов. Всё под рукой.' },
    { q: 'В порту был?', a: 'Да, смотрел на корабли. Дорого, но красиво.' },
    { q: 'Корабли в порту дорогие?', a: 'Очень. Но для дальних поездок нужны.' },
    { q: 'Порт всегда занят?', a: 'Да, много торговцев и путешественников.' },
    { q: 'Можно уплыть из города?', a: 'Можно, но зачем? Здесь всё есть.' },
    { q: 'Порт интересное место?', a: 'Да, там всегда что-то происходит.' },
    { q: 'Корабли надёжные?', a: 'Да, но дорогие. Лучше пешком.' },
    { q: 'В порту можно что-то купить?', a: 'Редкие товары, но дорого.' },
    { q: 'Порт далеко?', a: 'Не очень. Минут десять пешком.' },
    { q: 'Кто-то уплывал из города?', a: 'Да, но большинство возвращается.' },
    { q: 'Порт — хорошее место?', a: 'Да, если есть деньги на корабли.' },
    { q: 'Какой у тебя уровень?', a: 'Невысокий. Ещё качаюсь.' },
    { q: 'Уровни растут медленно.', a: 'Да, но с каждым уровнем становится интереснее.' },
    { q: 'На каком уровне лучше идти в подземелье?', a: 'С первого. Начинай с первого этажа.' },
    { q: 'Уровни дают очки характеристик?', a: 'Да, вкладывай в атаку и защиту.' },
    { q: 'Как быстро прокачиваться?', a: 'Фармить в подземелье и выполнять квесты.' },
    { q: 'Высокий уровень важен?', a: 'Да, открывает новые этажи и возможности.' },
    { q: 'Сколько опыта нужно для уровня?', a: 'Зависит от уровня. Чем выше — тем больше.' },
    { q: 'Опыт дают только мобы?', a: 'И квесты. Выполняй задания гильдии.' },
    { q: 'Прокачка долгая?', a: 'Да, но это часть игры.' },
    { q: 'Какой уровень считается высоким?', a: 'От двадцатого. Но до него ещё далеко.' },
    { q: 'Какой у тебя класс?', a: 'Воин. Простой и надёжный.' },
    { q: 'Классы сильно отличаются?', a: 'Да, у каждого свои навыки.' },
    { q: 'Какой класс самый сильный?', a: 'Зависит от стиля игры. Все хороши.' },
    { q: 'Навыки прокачиваются сами?', a: 'Да, в бою. Чем больше используешь — тем сильнее.' },
    { q: 'У какого класса лучшие навыки?', a: 'У всех по-разному. Выбирай по стилю.' },
    { q: 'Нужно менять класс?', a: 'Нельзя. Выбирай с умом с самого начала.' },
    { q: 'Навыки важны в бою?', a: 'Очень. Без них сложно выжить.' },
    { q: 'Как прокачивать навыки быстрее?', a: 'Используй их в бою. Чаще — быстрее.' },
    { q: 'У каждого класса уникальные навыки?', a: 'Да, у всех по-своему.' },
    { q: 'Навыки можно улучшить?', a: 'Да, они растут с использованием.' },
    { q: 'Ищешь группу на четвёртый?', a: 'Пока сольно качаю. Если соберёшь — дай знать.' },
    { q: 'Слышал, кто-то из гильдии ушёл в подземелье и не вернулся.', a: 'Бывает. Не лезь глубже, чем можешь. Сначала фарм, потом этажи.' },
    { q: 'Где лучше фармить Колл?', a: 'Чем глубже этаж — тем больше дроп. Но и мобы крепче.' },
    { q: 'Сегодня хорошая погода.', a: 'Да, идеально для похода в подземелье.' },
    { q: 'Сколько времени играешь?', a: 'Недавно начал. Ещё осваиваюсь.' },
    { q: 'Нравится здесь?', a: 'Да, город живой. Всегда что-то происходит.' },
    { q: 'Планы на сегодня?', a: 'В подземелье. Нужно прокачаться.' },
    { q: 'Устал от фарма?', a: 'Немного, но это часть игры.' },
    { q: 'Что делаешь в свободное время?', a: 'Готовлюсь к следующему походу в подземелье.' },
    { q: 'Здесь много интересного?', a: 'Да, подземелье, гильдия, квесты. Скучать не приходится.' },
    { q: 'Откуда ты пришёл?', a: 'Из другого города. Искал приключений.' },
    { q: 'Как попал в Эйзергейт?', a: 'Услышал про подземелье. Решил попробовать.' },
    { q: 'Что привело тебя сюда?', a: 'Жажда приключений и хорошего лута.' },
    { q: 'Раньше чем-то другим занимался?', a: 'Торговал. Но это скучно.' },
    { q: 'Есть семья?', a: 'Да, в другом городе. Зарабатываю здесь.' },
    { q: 'Почему стал авантюристом?', a: 'Хотел свободы и приключений.' },
    { q: 'Как долго здесь?', a: 'Недавно. Ещё осваиваюсь.' },
    { q: 'Планируешь остаться?', a: 'Пока да. Здесь интересно.' },
    { q: 'Что тебе нравится здесь?', a: 'Подземелье и возможность заработать.' },
    { q: 'Есть мечта?', a: 'Дойти до самого глубокого этажа.' },
    { q: 'Как выжить в подземелье?', a: 'Хорошая экипировка, зелья и не лезь глубже, чем можешь.' },
    { q: 'Что важнее — атака или защита?', a: 'Оба важны. Баланс — ключ к успеху.' },
    { q: 'Стоит ли рисковать?', a: 'Иногда да. Но не переоценивай силы.' },
    { q: 'Как быстро заработать?', a: 'Фармить в подземелье. Постоянно.' },
    { q: 'Что делать новичку?', a: 'Начать с первого этажа. Не спешить.' },
    { q: 'Как подготовиться к боссу?', a: 'Максимальная экипировка и много зелий.' },
    { q: 'Стоит ли покупать или лучше дропать?', a: 'Дропать дешевле, но дольше.' },
    { q: 'Как выбрать этаж?', a: 'Тот, где можешь быстро убивать мобов.' },
    { q: 'Что важнее — опыт или Колл?', a: 'Оба важны. Балансируй.' },
    { q: 'Как не умереть?', a: 'Не лезь глубже, чем можешь. И носи зелья.' },
    { q: 'Слышал про сокровища в подземелье.', a: 'Да, говорят, на самых глубоких этажах.' },
    { q: 'Есть легенды о подземелье?', a: 'Много. Но проверить сложно.' },
    { q: 'Кто-то доходил до конца?', a: 'Говорят, да. Но никто не видел.' },
    { q: 'Что на самом глубоком этаже?', a: 'Не знаю. Ещё не доходил.' },
    { q: 'Есть секреты в подземелье?', a: 'Наверное. Но их ещё не открыли.' },
    { q: 'Слышал про скрытые комнаты.', a: 'Да, но их сложно найти.' },
    { q: 'Есть мифы о городе?', a: 'Много. Но что правда — неизвестно.' },
    { q: 'Кто построил подземелье?', a: 'Неизвестно. Оно было всегда.' },
    { q: 'Есть тайны в Эйзергейте?', a: 'Наверное. Но их ещё не раскрыли.' },
    { q: 'Что за история у города?', a: 'Длинная. Но детали забыты.' },
    { q: 'Устал от постоянного фарма.', a: 'Понимаю. Но это единственный способ прокачаться.' },
    { q: 'Всё дорого в городе.', a: 'Да, инфляция. Но фарм помогает.' },
    { q: 'Сложно найти хорошую экипировку.', a: 'Да, но в подземелье всё есть.' },
    { q: 'Мобы слишком сильные.', a: 'Иди на более низкий этаж. Не спеши.' },
    { q: 'Не хватает Колл.', a: 'Фарми больше. Это единственный способ.' },
    { q: 'Прокачка медленная.', a: 'Да, но это нормально. Не спеши.' },
    { q: 'Скучно иногда.', a: 'Иди в подземелье. Там всегда интересно.' },
    { q: 'Нужна помощь, но некому.', a: 'Попробуй сам. Или найди группу.' },
    { q: 'Всё повторяется.', a: 'Да, но с каждым уровнем становится интереснее.' },
    { q: 'Трудно выжить.', a: 'Улучшай экипировку и не лезь глубже, чем можешь.' },
    { q: 'Какие у тебя планы?', a: 'Прокачаться и дойти до глубоких этажей.' },
    { q: 'Что хочешь достичь?', a: 'Высокого уровня и хорошей экипировки.' },
    { q: 'Есть цель?', a: 'Да, стать сильнее и богаче.' },
    { q: 'Куда дальше?', a: 'В подземелье. Глубже и глубже.' },
    { q: 'Что будешь делать?', a: 'Фармить и прокачиваться.' },
    { q: 'Есть мечта?', a: 'Дойти до конца подземелья.' },
    { q: 'Куда стремишься?', a: 'К вершине. Стать самым сильным.' },
    { q: 'Что важнее всего?', a: 'Прокачка и хорошая экипировка.' },
    { q: 'Есть амбиции?', a: 'Да, хочу достичь многого.' },
    { q: 'К чему стремишься?', a: 'К силе и богатству.' },
    { q: 'Зачем мы здесь?', a: 'Искать приключения и зарабатывать.' },
    { q: 'В чём смысл всего этого?', a: 'В развитии и достижении целей.' },
    { q: 'Стоит ли игра свеч?', a: 'Да, если тебе нравится.' },
    { q: 'Что важнее в жизни?', a: 'То, что делает тебя счастливым.' },
    { q: 'Есть ли смысл во всём этом?', a: 'Конечно. В развитии и росте.' },
    { q: 'Почему мы фармим?', a: 'Чтобы стать сильнее и богаче.' },
    { q: 'Что делает жизнь интересной?', a: 'Приключения и достижения.' },
    { q: 'В чём радость?', a: 'В прогрессе и новых возможностях.' },
    { q: 'Что важно?', a: 'То, что приносит удовольствие.' },
    { q: 'Зачем всё это?', a: 'Чтобы стать лучше и сильнее.' }
];

// Одиночные сообщения НПС (мысли, воспоминания, комментарии) - более 150 сообщений
const NPC_AMBIENT_MESSAGES = [
    'Скоро снова в подземелье. Надо подготовиться.', 'Вчера был на третьем этаже. Сложно, но интересно.', 'Подземелье манит. Хочется идти глубже.',
    'Этажи становятся сложнее. Но и интереснее.', 'Нужно вернуться в подземелье. Там мой путь.', 'Подземелье — это жизнь. Всё остальное — ожидание.',
    'Каждый этаж — новое испытание. Люблю это.', 'В подземелье время летит незаметно.', 'Глубокие этажи пугают, но манят.', 'Подземелье учит быть осторожным.',
    'Вчера еле одолел элитного моба. Но лут того стоил.', 'Мобы становятся сильнее. Нужно улучшать экипировку.', 'Боссы страшные, но награда велика.',
    'Каждый бой — урок. Учусь на ошибках.', 'Мобы разные. Каждый требует своей тактики.', 'Элитные мобы редкие, но ценные.', 'Бой — это искусство. Постоянно совершенствуюсь.',
    'Мобы не прощают ошибок. Нужна концентрация.', 'Каждый моб — вызов. Принимаю его.', 'Бои закаляют. Становлюсь сильнее.',
    'Нужно новое оружие. Старое уже не тянет.', 'Экипировка решает всё. Без неё никуда.', 'Хочу легендарное оружие. Но это дорого.',
    'Оружейная подняла цены. Придётся больше фармить.', 'Хорошая экипировка — залог успеха.', 'Оружие — это всё. Без него ты никто.',
    'Нужно улучшить броню. Мобы бьют больно.', 'Экипировка дорогая, но необходимая.', 'Ищу идеальное оружие. Пока не нашёл.', 'Экипировка делает разницу. Инвестирую в неё.',
    'Зелья заканчиваются быстро. Нужно пополнить запас.', 'Целительница берёт дорого. Но альтернативы нет.', 'Зелья — это жизнь. Без них не выжить.',
    'Нужно больше зелий. В подземелье всё пригодится.', 'Зелья дорогие, но необходимые.', 'Аптека — спасение. Всегда там закупаюсь.',
    'Зелья помогают выжить. Не экономь на них.', 'Без зелий в подземелье делать нечего.', 'Зелья — это инвестиция в выживание.', 'Целительница знает своё дело. Но дорого берёт.',
    'Гильдия даёт хорошие квесты. Выполняю регулярно.', 'Гильдмастер строгий, но справедливый.', 'Квесты — отличный способ заработать.',
    'В гильдии всегда можно найти работу.', 'Квесты помогают прокачаться. Беру постоянно.', 'Гильдия — центр жизни авантюриста.',
    'Квесты интересные. Всегда что-то новое.', 'Гильдмастер знает, что нужно делать.', 'Гильдия объединяет. Хорошее место.', 'Квесты дают цель. Это важно.',
    'Банк надёжный. Храню там свои сбережения.', 'Банк даёт проценты. Маленькие, но лучше, чем ничего.', 'Деньги в банке безопасны. Не потеряю при смерти.',
    'Банк — хорошее место для хранения Колл.', 'Храню часть денег в банке. На всякий случай.', 'Банк помогает сохранить заработанное.',
    'Деньги в банке работают. Проценты капают.', 'Банк надёжен. Доверяю ему свои сбережения.', 'Храню в банке то, что не нужно сейчас.', 'Банк — это безопасность. Важно для авантюриста.',
    'Эйзергейт — хороший город. Всё под рукой.', 'Город живой. Всегда что-то происходит.', 'Эфирные врата — центр жизни. Люблю это место.',
    'Город развивается. Постоянно что-то новое.', 'Эйзергейт — дом авантюристов. Здесь моё место.', 'Город безопасный. Можно расслабиться.',
    'В городе всё есть. Не нужно никуда ехать.', 'Эйзергейт — идеальное место для авантюриста.', 'Город удобный. Всё рядом.', 'Люблю этот город. Здесь моя жизнь.',
    'Уровни растут медленно. Но это нормально.', 'Прокачка — это путь. Иду по нему.', 'С каждым уровнем открывается новое.',
    'Уровни дают возможности. Использую их.', 'Прокачка долгая, но интересная.', 'Каждый уровень — достижение. Горжусь этим.',
    'Уровни открывают этажи. Это мотивация.', 'Прокачка требует времени. Но оно того стоит.', 'С каждым уровнем становлюсь сильнее.', 'Уровни — это прогресс. Вижу его.',
    'Раньше жил в другом городе. Но здесь лучше.', 'Пришёл сюда недавно. Ещё осваиваюсь.', 'Искал приключений. Нашёл их здесь.',
    'Бросил старую жизнь. Начал новую здесь.', 'Пришёл за славой. Нашёл её в подземелье.', 'Искал богатства. Нашёл их здесь.',
    'Пришёл за приключениями. Не разочаровался.', 'Бросил всё ради этого места. Не жалею.', 'Искал смысл. Нашёл его здесь.', 'Пришёл с мечтой. Реализую её.',
    'Жизнь авантюриста нелёгкая. Но интересная.', 'Каждый день — новое приключение. Люблю это.', 'Риск — часть жизни. Принимаю его.',
    'Приключения делают жизнь интересной.', 'Каждый день учит чему-то новому.', 'Жизнь полна возможностей. Использую их.',
    'Каждый день — шанс стать лучше.', 'Приключения — это жизнь. Без них скучно.', 'Рисковать страшно, но необходимо.', 'Жизнь коротка. Нужно использовать её.',
    'Скоро пойду в подземелье. Нужно подготовиться.', 'Планирую прокачаться. Это моя цель.', 'Хочу улучшить экипировку. Работаю над этим.',
    'Планы большие. Буду их реализовывать.', 'Стремлюсь к новым высотам. Не останавливаюсь.', 'Цели ясны. Иду к ним.',
    'Планы амбициозные. Но выполнимые.', 'Стремлюсь стать лучше. Каждый день.', 'Планы на будущее большие. Работаю над ними.', 'Цели мотивируют. Двигаюсь вперёд.',
    'Всё имеет смысл. Нужно его найти.', 'Жизнь — это путь. Иду по нему.', 'Каждый день — подарок. Использую его.',
    'Всё происходит не просто так. Есть причина.', 'Жизнь учит. Учусь у неё.', 'Каждый опыт ценен. Накапливаю его.',
    'Жизнь полна уроков. Учусь постоянно.', 'Всё имеет значение. Ценю это.', 'Жизнь интересная. Наслаждаюсь ею.', 'Каждый момент важен. Живу им.',
    'Сегодня хороший день. Всё идёт хорошо.', 'Настроение отличное. Готов к приключениям.', 'Всё в порядке. Продолжаю свой путь.',
    'День задался. Всё получается.', 'Настроение боевое. Готов к подземелью.', 'Всё хорошо. Двигаюсь вперёд.',
    'День продуктивный. Много сделал.', 'Настроение позитивное. Всё будет хорошо.', 'Всё идёт по плану. Доволен.', 'День удачный. Продолжаю в том же духе.'
];

// Уникальные НПС подземелья
const dungeonUniqueNpcs = [
    {
        id: 'rare_merchant',
        name: 'Редкий торговец Кайн',
        icon: '🧙‍♂️',
        role: 'Странствующий торговец',
        description: 'Появляется из ниоткуда и исчезает так же быстро. Ходят слухи, что он видит истинную природу предметов.',
        floors: [3, 4, 5, 6, 7, 8, 9, 10],
        type: 'merchant',
        itemsNormal: [
            { name: 'Клинок искателя', icon: '🗡️', price: 1200, attack: 20, type: 'weapon', rarity: 'rare' },
            { name: 'Плащ следопыта', icon: '🧥', price: 1000, defense: 14, type: 'armor', rarity: 'rare' }
        ],
        itemsHidden: [
            { name: 'Клинок судьбы', icon: '⚔️', price: 3000, attack: 32, type: 'weapon', rarity: 'legendary' },
            { name: 'Кольцо неведомого', icon: '💍', price: 2800, attack: 6, defense: 6, type: 'accessory', rarity: 'mythic' }
        ],
        normalQuestTemplateId: 'quest_rare_merchant_normal',
        hiddenQuestTemplateId: 'quest_rare_merchant_hidden'
    }
];

// Монстры (для обратной совместимости); key — для mobArt (портреты)
const monsters = [
    { key: 'goblin', name: 'Гоблин', icon: '👹', baseHP: 50, baseAttack: 5, baseDefense: 2, goldReward: 10, xpReward: 25 },
    { key: 'orc', name: 'Орк', icon: '👺', baseHP: 80, baseAttack: 8, baseDefense: 3, goldReward: 20, xpReward: 40 },
    { key: 'frost_troll', name: 'Тролль', icon: '🧌', baseHP: 120, baseAttack: 12, baseDefense: 5, goldReward: 35, xpReward: 60 },
    { key: 'dragon_whelp', name: 'Дракон', icon: '🐉', baseHP: 200, baseAttack: 20, baseDefense: 8, goldReward: 100, xpReward: 150 },
    { key: 'fire_demon', name: 'Демон', icon: '😈', baseHP: 300, baseAttack: 30, baseDefense: 12, goldReward: 200, xpReward: 300 }
];

// Типы оружия (оружейная лавка) — ближний бой
const WEAPON_TYPES = [
    { key: 'katana', name: 'Катаны', icon: '🗡️' },
    { key: 'twoHandSword', name: 'Двуручные мечи', icon: '⚔️' },
    { key: 'oneHandSword', name: 'Одноручные мечи', icon: '🗡️' },
    { key: 'dagger', name: 'Кинжалы', icon: '🔪' },
    { key: 'axe', name: 'Топоры', icon: '🪓' },
    { key: 'greataxe', name: 'Секиры', icon: '🪓' },
    { key: 'mace', name: 'Булавы', icon: '🔨' },
    { key: 'warhammer', name: 'Боевые молоты', icon: '🔨' },
    { key: 'spear', name: 'Копья', icon: '🔱' },
    { key: 'halberd', name: 'Алебарды', icon: '⚔️' },
    { key: 'rapier', name: 'Рапиры', icon: '🗡️' },
    { key: 'scimitar', name: 'Ятаганы', icon: '🗡️' },
    { key: 'saber', name: 'Сабли', icon: '🗡️' },
    { key: 'club', name: 'Дубинки', icon: '🏏' },
    { key: 'flail', name: 'Боевые цепи', icon: '⛓️' },
    { key: 'trident', name: 'Трезубцы', icon: '🔱' },
    { key: 'naginata', name: 'Нагинаты', icon: '⚔️' },
    { key: 'wakizashi', name: 'Вакидзаси', icon: '🗡️' },
    { key: 'tanto', name: 'Танто', icon: '🔪' },
    { key: 'quarterstaff', name: 'Боевые посохи', icon: '🪵' }
];

// Типы брони (лавка бронника)
const ARMOR_TYPES = [
    { key: 'light', name: 'Лёгкая броня', icon: '🦺' },
    { key: 'medium', name: 'Средняя броня', icon: '🛡️' },
    { key: 'heavy', name: 'Тяжёлая броня', icon: '⛑️' }
];

// Материалы для оружия (кожа → обогащённый хаосиум); adj — прилагательное для оружия
const MATERIALS_WEAPON = [
    { key: 'leather', name: 'кожа', adj: 'Кожаный', tier: 1, levelReq: 1, attackReq: 0, defenseReq: 0, attackMul: 0.5, priceMul: 1 },
    { key: 'wood', name: 'дерево', adj: 'Деревянный', tier: 2, levelReq: 2, attackReq: 0, defenseReq: 0, attackMul: 0.6, priceMul: 1.2 },
    { key: 'copper', name: 'медь', adj: 'Медный', tier: 3, levelReq: 4, attackReq: 5, defenseReq: 0, attackMul: 0.8, priceMul: 1.5 },
    { key: 'bronze', name: 'бронза', adj: 'Бронзовый', tier: 4, levelReq: 6, attackReq: 10, defenseReq: 0, attackMul: 1, priceMul: 2 },
    { key: 'iron', name: 'железо', adj: 'Железный', tier: 5, levelReq: 10, attackReq: 20, defenseReq: 5, attackMul: 1.2, priceMul: 3 },
    { key: 'steel', name: 'сталь', adj: 'Стальной', tier: 6, levelReq: 15, attackReq: 35, defenseReq: 10, attackMul: 1.5, priceMul: 5 },
    { key: 'mithril', name: 'мифрил', adj: 'Мифриловый', tier: 7, levelReq: 22, attackReq: 50, defenseReq: 15, attackMul: 1.9, priceMul: 8 },
    { key: 'adamantite', name: 'адамантит', adj: 'Адамантитовый', tier: 8, levelReq: 30, attackReq: 70, defenseReq: 25, attackMul: 2.4, priceMul: 12 },
    { key: 'orichalcum', name: 'орихалк', adj: 'Орихалковый', tier: 9, levelReq: 38, attackReq: 90, defenseReq: 35, attackMul: 3, priceMul: 18 },
    { key: 'ancient_bone', name: 'кость древнего', adj: 'Из кости древнего', tier: 10, levelReq: 45, attackReq: 110, defenseReq: 45, attackMul: 3.6, priceMul: 25 },
    { key: 'chaosium', name: 'хаосиум', adj: 'Хаосиумовый', tier: 11, levelReq: 52, attackReq: 130, defenseReq: 55, attackMul: 4.2, priceMul: 35 },
    { key: 'chaosium_enriched', name: 'обогащённый хаосиум', adj: 'Из обогащённого хаосиума', tier: 12, levelReq: 60, attackReq: 150, defenseReq: 70, attackMul: 5, priceMul: 50 }
];

// Материалы для брони; adj — прилагательное для брони (жен. род)
const MATERIALS_ARMOR = [
    { key: 'leather', name: 'кожа', adj: 'Кожаная', tier: 1, levelReq: 1, attackReq: 0, defenseReq: 0, defenseMul: 0.5, priceMul: 1 },
    { key: 'hardened_leather', name: 'дублёная кожа', adj: 'Из дублёной кожи', tier: 2, levelReq: 3, attackReq: 0, defenseReq: 0, defenseMul: 0.7, priceMul: 1.3 },
    { key: 'copper', name: 'медь', adj: 'Медная', tier: 3, levelReq: 5, attackReq: 0, defenseReq: 5, defenseMul: 0.9, priceMul: 1.6 },
    { key: 'bronze', name: 'бронза', adj: 'Бронзовая', tier: 4, levelReq: 8, attackReq: 5, defenseReq: 10, defenseMul: 1.1, priceMul: 2.2 },
    { key: 'iron', name: 'железо', adj: 'Железная', tier: 5, levelReq: 12, attackReq: 10, defenseReq: 20, defenseMul: 1.4, priceMul: 3.5 },
    { key: 'steel', name: 'сталь', adj: 'Стальная', tier: 6, levelReq: 18, attackReq: 20, defenseReq: 35, defenseMul: 1.8, priceMul: 5.5 },
    { key: 'mithril', name: 'мифрил', adj: 'Мифриловая', tier: 7, levelReq: 25, attackReq: 35, defenseReq: 50, defenseMul: 2.2, priceMul: 9 },
    { key: 'adamantite', name: 'адамантит', adj: 'Адамантитовая', tier: 8, levelReq: 32, attackReq: 50, defenseReq: 70, defenseMul: 2.7, priceMul: 14 },
    { key: 'orichalcum', name: 'орихалк', adj: 'Орихалковая', tier: 9, levelReq: 40, attackReq: 70, defenseReq: 90, defenseMul: 3.3, priceMul: 21 },
    { key: 'dragon_scale', name: 'чешуя дракона', adj: 'Из чешуи дракона', tier: 10, levelReq: 47, attackReq: 90, defenseReq: 110, defenseMul: 4, priceMul: 30 },
    { key: 'chaosium', name: 'хаосиум', adj: 'Хаосиумовая', tier: 11, levelReq: 54, attackReq: 110, defenseReq: 130, defenseMul: 4.8, priceMul: 42 },
    { key: 'chaosium_enriched', name: 'обогащённый хаосиум', adj: 'Из обогащённого хаосиума', tier: 12, levelReq: 62, attackReq: 135, defenseReq: 155, defenseMul: 5.5, priceMul: 58 }
];

const WEAPON_VARIANTS = ['', 'охотника', 'стража', 'ярости', 'закалённая', 'укреплённая', 'витязя', 'тени', 'пламени', 'льда'];
const ARMOR_VARIANTS = ['', 'усиленная', 'латная', 'чешуйчатая', 'кольчужная', 'бригантина', 'нагрудная', 'полная', 'мастера', 'легенды'];

const WEAPON_TYPE_NAMES = { katana: 'катана', twoHandSword: 'двуручный меч', oneHandSword: 'одноручный меч', dagger: 'кинжал', axe: 'топор', greataxe: 'секира', mace: 'булава', warhammer: 'боевой молот', spear: 'копьё', halberd: 'алебарда', rapier: 'рапира', scimitar: 'ятаган', saber: 'сабля', club: 'дубинка', flail: 'боевой цеп', trident: 'трезубец', naginata: 'нагината', wakizashi: 'вакидзаси', tanto: 'танто', quarterstaff: 'боевой посох' };

let weaponCatalog = null;
let armorerCatalog = null;
let magicWeaponCatalog = null;
let jewelerCatalog = null;

function buildWeaponCatalog() {
    if (weaponCatalog) return weaponCatalog;
    weaponCatalog = {};
    const baseAttack = 8;
    const basePrice = 80;
    WEAPON_TYPES.forEach(wt => {
        const list = [];
        const typeName = WEAPON_TYPE_NAMES[wt.key] || wt.name;
        MATERIALS_WEAPON.forEach((mat, mi) => {
            WEAPON_VARIANTS.forEach((v, vi) => {
                const variantMul = 1 + vi * 0.08;
                const atk = Math.max(1, Math.floor(baseAttack * mat.attackMul * variantMul * (1 + mi * 0.05)));
                const price = Math.max(10, Math.floor(basePrice * mat.priceMul * variantMul * (1 + mi * 0.1)));
                let name = mat.adj + ' ' + typeName;
                if (v) name += ' ' + v;
                list.push({
                    name,
                    icon: wt.icon,
                    type: 'weapon',
                    attack: atk,
                    price,
                    rarity: mi < 3 ? 'common' : mi < 6 ? 'uncommon' : mi < 9 ? 'rare' : 'epic',
                    levelReq: mat.levelReq,
                    attackReq: mat.attackReq,
                    defenseReq: mat.defenseReq,
                    materialKey: mat.key,
                    weaponTypeKey: wt.key
                });
            });
        });
        weaponCatalog[wt.key] = list;
    });
    return weaponCatalog;
}

function buildMagicWeaponCatalog() {
    if (magicWeaponCatalog) return magicWeaponCatalog;
    // Используем только посохи и связанные с магами виды оружия
    const MAGIC_KEYS = ['quarterstaff', 'mace', 'warhammer'];
    magicWeaponCatalog = {};
    buildWeaponCatalog();
    MAGIC_KEYS.forEach(key => {
        if (weaponCatalog[key]) magicWeaponCatalog[key] = weaponCatalog[key];
    });
    return magicWeaponCatalog;
}

function buildJewelerCatalog() {
    if (jewelerCatalog) return jewelerCatalog;
    jewelerCatalog = [
        { name: 'Кольцо маны', icon: '💍', type: 'accessory', accessorySlot: 'ring', attack: 3, defense: 0, price: 600, rarity: 'uncommon' },
        { name: 'Кольцо заклинателя', icon: '💍', type: 'accessory', accessorySlot: 'ring', attack: 5, defense: 1, price: 900, rarity: 'rare' },
        { name: 'Ожерелье мудреца', icon: '📿', type: 'accessory', accessorySlot: 'necklace', attack: 4, defense: 2, price: 1100, rarity: 'rare' },
        { name: 'Амулет защиты', icon: '🛡️', type: 'accessory', accessorySlot: 'necklace', attack: 0, defense: 6, price: 1000, rarity: 'rare' },
        { name: 'Браслеты магии', icon: '🔗', type: 'accessory', accessorySlot: 'bracelet', attack: 4, defense: 1, price: 800, rarity: 'uncommon' },
        { name: 'Браслеты стихий', icon: '🔥', type: 'accessory', accessorySlot: 'bracelet', attack: 6, defense: 2, price: 1300, rarity: 'epic' },
        { name: 'Серьги чародея', icon: '👂', type: 'accessory', accessorySlot: 'earring', attack: 3, defense: 1, price: 700, rarity: 'uncommon' },
        { name: 'Серьги архимага', icon: '✨', type: 'accessory', accessorySlot: 'earring', attack: 7, defense: 2, price: 1500, rarity: 'epic' }
    ].map(normalizeItem);
    return jewelerCatalog;
}
function buildArmorerCatalog() {
    if (armorerCatalog) return armorerCatalog;
    armorerCatalog = {};
    const baseDefense = 6;
    const basePrice = 70;
    const armorKind = { light: 'лёгкая броня', medium: 'средняя броня', heavy: 'тяжёлая броня' };
    ARMOR_TYPES.forEach(at => {
        const list = [];
        const kind = armorKind[at.key];
        MATERIALS_ARMOR.forEach((mat, mi) => {
            ARMOR_VARIANTS.forEach((v, vi) => {
                const variantMul = 1 + vi * 0.07;
                const def = Math.max(1, Math.floor(baseDefense * mat.defenseMul * variantMul * (1 + mi * 0.05)));
                const price = Math.max(10, Math.floor(basePrice * mat.priceMul * variantMul * (1 + mi * 0.1)));
                let name = mat.adj + ' ' + kind;
                if (v) name += ' ' + v;
                list.push({
                    name,
                    icon: at.icon,
                    type: 'armor',
                    defense: def,
                    price,
                    rarity: mi < 3 ? 'common' : mi < 6 ? 'uncommon' : mi < 9 ? 'rare' : 'epic',
                    levelReq: mat.levelReq,
                    attackReq: mat.attackReq,
                    defenseReq: mat.defenseReq,
                    materialKey: mat.key,
                    armorTypeKey: at.key
                });
            });
        });
        armorerCatalog[at.key] = list;
    });
    return armorerCatalog;
}

// Валюта: Колл; от 1М+ — МКолл (Мега Колл)
function formatCurrency(n) {
    if (n == null || typeof n !== 'number') return '0 Колл';
    const v = Math.floor(n);
    if (v >= 1e6) {
        const m = (n / 1e6).toFixed(2).replace(/\.?0+$/, '');
        return m + ' МКолл';
    }
    return v.toLocaleString('ru-RU') + ' Колл';
}

// Магазины (зелья — аптека; оружие/броня — отдельные лавки с каталогами)
const shops = {
    potionShop: [
        { name: 'Зелье здоровья', icon: '🧪', price: 50, hpRestore: 50, type: 'potion', rarity: 'common',
            description: 'Простое снадобье из трав. Восстанавливает 50 HP. Незаменимо в первых походах.' },
        { name: 'Большое зелье', icon: '🧪', price: 150, hpRestore: 150, type: 'potion', rarity: 'uncommon',
            description: 'Улучшенный рецепт Миры. Восстанавливает 150 HP. Держи при себе перед глубинными этажами.' },
        { name: 'Эликсир здоровья', icon: '❤️', price: 350, hpRestore: 300, type: 'potion', rarity: 'rare',
            description: 'Мощное лечение. Восстанавливает 300 HP. Готовится из редких компонентов.' },
        { name: 'Великое зелье', icon: '💚', price: 800, hpRestore: 500, type: 'potion', rarity: 'epic',
            description: 'Пик алхимии аптеки. Восстанавливает 500 HP. Спасёт от верной смерти.' },
        { name: 'Эликсир опыта', icon: '✨', price: 200, xpBonus: 50, type: 'potion', rarity: 'rare',
            description: 'Добавляет 50 очков опыта при использовании. Полезно на старте.' },
        { name: 'Большой эликсир опыта', icon: '🌟', price: 600, xpBonus: 200, type: 'potion', rarity: 'epic',
            description: 'Даёт 200 очков опыта. Ценится искателями приключений.' },
        { name: 'Зелье силы', icon: '💪', price: 180, attackBuff: 5, attackBuffTurns: 5, type: 'potion', rarity: 'uncommon',
            description: '+5 к атаке на 5 ходов в бою. Перед схваткой с боссом — то, что нужно.' },
        { name: 'Зелье защиты', icon: '🛡️', price: 180, defenseBuff: 5, defenseBuffTurns: 5, type: 'potion', rarity: 'uncommon',
            description: '+5 к защите на 5 ходов. Снижает входящий урон в подземелье.' },
        { name: 'Зелье удачи', icon: '🍀', price: 250, critBuff: 10, critBuffTurns: 3, type: 'potion', rarity: 'rare',
            description: '+10% к шансу критического удара на 3 хода. Для любителей риска.' },
        { name: 'Антидот', icon: '🩹', price: 80, type: 'potion', rarity: 'common', curePoison: true,
            description: 'Снимает отравление. Некоторые мобы в подземелье ядовиты.' },
        { name: 'Эликсир бодрости', icon: '⚡', price: 120, hpRestore: 30, type: 'potion', rarity: 'common',
            description: 'Лёгкое восстановление и прилив сил. 30 HP. Дёшево и сердито.' },
        { name: 'Кровяной эликсир', icon: '🩸', price: 450, hpRestore: 200, hpRestorePercent: 10, type: 'potion', rarity: 'epic',
            description: 'Восстанавливает 200 HP + 10% от макс. HP. Чем крепче воин, тем выгоднее.' },
        { name: 'Слеза феникса', icon: '🔥', price: 1200, hpRestore: 999, type: 'potion', rarity: 'legendary',
            description: 'Почти полное исцеление. Восстанавливает до 999 HP. Редчайший рецепт Миры.' }
    ]
};

// Инициализация игры
function initGame() {
    loadGame();
    normalizeGameState();
    
    if (!gameState.characterCreated) {
        showIntro();
    } else {
        showGameScreen();
        initGameScreen();
    }
}

function normalizeGameState() {
    // Восстановить новые поля в старых сохранениях (миграция)
    if (!gameState.player) gameState.player = {};

    // базовые поля
    if (typeof gameState.player.level !== 'number' || gameState.player.level < 1) {
        gameState.player.level = 1;
    }
    if (typeof gameState.player.xp !== 'number' || gameState.player.xp < 0) {
        gameState.player.xp = 0;
    }
    if (typeof gameState.player.xpNeeded !== 'number' || gameState.player.xpNeeded <= 0) {
        gameState.player.xpNeeded = Math.floor(100 * Math.pow(1.5, gameState.player.level - 1));
    }
    if (typeof gameState.player.luck !== 'number') gameState.player.luck = 0;
    if (typeof gameState.player.statPoints !== 'number') gameState.player.statPoints = 0;
    if (!gameState.player.skills || typeof gameState.player.skills !== 'object') gameState.player.skills = {};
    if (!Array.isArray(gameState.player.inventory)) gameState.player.inventory = [];
    if (!Array.isArray(gameState.player.vehicles)) gameState.player.vehicles = [];
    if (!gameState.player.mobEncyclopedia || typeof gameState.player.mobEncyclopedia !== 'object') gameState.player.mobEncyclopedia = {};
    if (typeof gameState.player.poisoned !== 'boolean') gameState.player.poisoned = false;
    if (!Array.isArray(gameState.player.fishInventory)) gameState.player.fishInventory = [];
    if (gameState.player.equippedTackle !== null && typeof gameState.player.equippedTackle !== 'object') gameState.player.equippedTackle = null;
    if (!gameState.player.landPlot || typeof gameState.player.landPlot !== 'object') {
        gameState.player.landPlot = { purchased: false, size: 1, buildings: [] };
    } else {
        if (typeof gameState.player.landPlot.purchased !== 'boolean') gameState.player.landPlot.purchased = false;
        if (typeof gameState.player.landPlot.size !== 'number') gameState.player.landPlot.size = 1;
        if (!Array.isArray(gameState.player.landPlot.buildings)) gameState.player.landPlot.buildings = [];
    }
    if (!gameState.player.combatBuffs || typeof gameState.player.combatBuffs !== 'object') {
        gameState.player.combatBuffs = { attack: 0, defense: 0, crit: 0, turnsLeft: 0 };
    } else {
        const b = gameState.player.combatBuffs;
        if (typeof b.attack !== 'number') b.attack = 0;
        if (typeof b.defense !== 'number') b.defense = 0;
        if (typeof b.crit !== 'number') b.crit = 0;
        if (typeof b.turnsLeft !== 'number') b.turnsLeft = 0;
    }

    // экипировка
    if (!gameState.player.equipment || typeof gameState.player.equipment !== 'object') {
        gameState.player.equipment = { weapon: null, armor: null, accessories: {} };
    } else {
        if (!('weapon' in gameState.player.equipment)) gameState.player.equipment.weapon = null;
        if (!('armor' in gameState.player.equipment)) gameState.player.equipment.armor = null;
        if (!gameState.player.equipment.accessories || typeof gameState.player.equipment.accessories !== 'object') {
            gameState.player.equipment.accessories = {};
        }
    }
    // миграция старого одиночного аксессуара в новые слоты
    if (gameState.player.equipment.accessory && !gameState.player.equipment.accessories.ring1) {
        gameState.player.equipment.accessories.ring1 = gameState.player.equipment.accessory;
        delete gameState.player.equipment.accessory;
    }

    // профессии
    if (!gameState.player.professions || typeof gameState.player.professions !== 'object') {
        gameState.player.professions = {};
    }
    // гарантируем все профессии из конфига (макс. уровень 100, xpNeeded по новой формуле)
    Object.keys(professionsConfig).forEach(key => {
        const conf = professionsConfig[key];
        const p = gameState.player.professions[key] || {};
        if (typeof p.level !== 'number') p.level = 0;
        if (typeof p.xp !== 'number') p.xp = 0;
        p.xpNeeded = professionXpNeededForLevel(conf, p.level);
        gameState.player.professions[key] = p;
    });

    // подземелье
    if (typeof gameState.currentDungeonFloor !== 'number') gameState.currentDungeonFloor = 0;
    if (typeof gameState.currentDungeon !== 'number' && gameState.currentDungeon !== null) gameState.currentDungeon = 1;

    // нормализация предметов (старые покупки из магазина могли быть без rarity/value/id)
    gameState.player.inventory = gameState.player.inventory.map(normalizeItem);
    if (gameState.player.equipment.weapon) gameState.player.equipment.weapon = normalizeItem(gameState.player.equipment.weapon);
    if (gameState.player.equipment.armor) gameState.player.equipment.armor = normalizeItem(gameState.player.equipment.armor);
    if (gameState.player.equipment.accessories && typeof gameState.player.equipment.accessories === 'object') {
        Object.keys(gameState.player.equipment.accessories).forEach(slotKey => {
            const it = gameState.player.equipment.accessories[slotKey];
            if (it) gameState.player.equipment.accessories[slotKey] = normalizeItem(it);
        });
    }

    // квесты
    if (!gameState.quests || typeof gameState.quests !== 'object') {
        gameState.quests = { active: [], completed: [], failed: [] };
    } else {
        if (!Array.isArray(gameState.quests.active)) gameState.quests.active = [];
        if (!Array.isArray(gameState.quests.completed)) gameState.quests.completed = [];
        if (!Array.isArray(gameState.quests.failed)) gameState.quests.failed = [];
    }
    
    // Выбранное задание для главной страницы
    if (typeof gameState.selectedQuestId !== 'string' && gameState.selectedQuestId !== null) {
        gameState.selectedQuestId = null;
    }
    
    // Состояние отдыха
    if (!gameState.restState || typeof gameState.restState !== 'object') {
        gameState.restState = {
            isResting: false,
            restStartTime: null,
            restDuration: 0,
            hpToRestore: 0,
            startHP: 0,
            restInterval: null
        };
    } else {
        // Сбрасываем состояние отдыха при загрузке (не продолжаем отдых после перезагрузки)
        if (gameState.restState.restInterval) {
            clearInterval(gameState.restState.restInterval);
        }
        gameState.restState.isResting = false;
        gameState.restState.restInterval = null;
    }

    // админ-панель
    if (!gameState.admin || typeof gameState.admin !== 'object') {
        gameState.admin = { loggedIn: false, username: '' };
    } else {
        if (typeof gameState.admin.loggedIn !== 'boolean') gameState.admin.loggedIn = false;
        if (typeof gameState.admin.username !== 'string') gameState.admin.username = '';
    }

    // гильдия
    if (!gameState.guild || typeof gameState.guild !== 'object') {
        gameState.guild = {
            created: false,
            name: '',
            level: 1,
            territoryLevel: 0,
            buildings: {
                hall: { level: 0, npcs: 0 },
                forge: { level: 0, npcs: 0 },
                barracks: { level: 0, npcs: 0 },
                farm: { level: 0, npcs: 0 },
                library: { level: 0, npcs: 0 }
            },
            npcs: []
        };
    } else {
        if (typeof gameState.guild.created !== 'boolean') gameState.guild.created = false;
        if (typeof gameState.guild.name !== 'string') gameState.guild.name = '';
        if (typeof gameState.guild.level !== 'number') gameState.guild.level = 1;
        if (typeof gameState.guild.territoryLevel !== 'number') gameState.guild.territoryLevel = 0;
        if (!gameState.guild.buildings || typeof gameState.guild.buildings !== 'object') {
            gameState.guild.buildings = {};
        }
        const b = gameState.guild.buildings;
        const ensureBuilding = (key) => {
            if (!b[key]) b[key] = { level: 0, npcs: 0 };
            if (typeof b[key].level !== 'number') b[key].level = 0;
            if (typeof b[key].npcs !== 'number') b[key].npcs = 0;
        };
        ensureBuilding('hall');
        ensureBuilding('forge');
        ensureBuilding('barracks');
        ensureBuilding('farm');
        ensureBuilding('library');
        if (!Array.isArray(gameState.guild.npcs)) gameState.guild.npcs = [];
    }

    // живые НПС
    if (!Array.isArray(gameState.livingNpcs)) gameState.livingNpcs = [];
    gameState.livingNpcs.forEach(n => normalizeLivingNpc(n));

    // чат
    if (!gameState.chat || typeof gameState.chat !== 'object') gameState.chat = { messages: [] };
    if (!Array.isArray(gameState.chat.messages)) gameState.chat.messages = [];
}

function normalizeLivingNpc(n) {
    if (!n.id) n.id = 'living_npc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
    if (!n.name || typeof n.name !== 'string') n.name = NPCS_JAPANESE_NAMES[Math.floor(Math.random() * NPCS_JAPANESE_NAMES.length)];
    if (!LIVING_NPC_CLASS_KEYS.includes(n.class)) n.class = LIVING_NPC_CLASS_KEYS[Math.floor(Math.random() * LIVING_NPC_CLASS_KEYS.length)];
    if (typeof n.level !== 'number') n.level = 1;
    if (typeof n.xp !== 'number') n.xp = 0;
    if (typeof n.xpNeeded !== 'number') n.xpNeeded = 100;
    const cc = characterClasses[n.class];
    const base = cc?.stats || { maxHP: 100, attack: 10, defense: 5, critChance: 5 };
    const mult = 1 + (n.level - 1) * 0.2;
    if (typeof n.maxHP !== 'number') n.maxHP = Math.floor((base.maxHP || 100) * mult);
    if (typeof n.hp !== 'number') n.hp = n.maxHP;
    if (typeof n.attack !== 'number') n.attack = Math.floor((base.attack || 10) * mult);
    if (typeof n.defense !== 'number') n.defense = Math.floor((base.defense || 5) * mult);
    if (typeof n.critChance !== 'number') n.critChance = base.critChance || 5;
    if (!n.equipment || typeof n.equipment !== 'object') n.equipment = { weapon: null, armor: null, accessory: null };
    if (!Array.isArray(n.inventory)) n.inventory = [];
    if (typeof n.gold !== 'number') n.gold = 50 + n.level * 20;
    if (!n.state || !['idle', 'hunting', 'selling', 'travelling'].includes(n.state)) n.state = 'idle';
    if (!n.location || !['city', 'dungeon', 'guild'].includes(n.location)) n.location = 'city';
    if (!Array.isArray(n.knowledge)) n.knowledge = [];
    if (!n.story || typeof n.story !== 'string') n.story = NPC_STORY_TEMPLATES[Math.floor(Math.random() * NPC_STORY_TEMPLATES.length)];
    if (typeof n.lastActionAt !== 'number') n.lastActionAt = 0;
    if (!n.skills || typeof n.skills !== 'object') n.skills = {};
    if (!Array.isArray(n.recentEvents)) n.recentEvents = [];
}

function normalizeItem(it) {
    if (!it || typeof it !== 'object') return it;
    const out = { ...it };
    if (!out.id) out.id = Date.now() + Math.random();
    if (!out.rarity || !itemRarity[out.rarity]) out.rarity = 'common';
    if (typeof out.value !== 'number') out.value = typeof out.price === 'number' ? out.price : 0;
    if (typeof out.attack !== 'number') out.attack = 0;
    if (typeof out.defense !== 'number') out.defense = 0;
    if (!out.icon) out.icon = '📦';
    if (!out.name) out.name = 'Предмет';
    // Категория предмета (если не указана, определяем автоматически)
    if (typeof itemCategories !== 'undefined' && (!out.category || !itemCategories[out.category])) {
        // Автоматическое определение категории на основе типа
        if (out.type === 'material') {
            // Для материалов определяем категорию на основе имени или других признаков
            const name = (out.name || '').toLowerCase();
            if (name.includes('ухо') || name.includes('кость') || name.includes('гоблин') || name.includes('скелет')) {
                out.category = 'trash'; // Мусор
            } else if (name.includes('руда') || name.includes('кристалл') || name.includes('эссенция')) {
                out.category = 'craft'; // Для крафта
            } else {
                out.category = 'resource'; // Ресурс по умолчанию
            }
        } else if (out.type === 'potion') {
            out.category = 'consumable';
        } else if (out.type === 'weapon' || out.type === 'armor' || out.type === 'accessory') {
            // Для экипировки категория не нужна, но можно добавить
            out.category = null;
        } else {
            out.category = 'resource'; // По умолчанию
        }
    }
    // Поддержка стакинга
    if (typeof out.count !== 'number') out.count = 1;
    if (typeof out.stackable !== 'boolean') {
        // Предметы можно стакать если это не броня или аксессуар (оружие теперь тоже стакается)
        out.stackable = !['armor', 'accessory'].includes(out.type);
    }
    return out;
}

// Функция для добавления предмета в инвентарь с поддержкой стакинга
function addItemToInventory(item) {
    if (!item) return false;
    const normalized = normalizeItem(item);
    
    // Если предмет можно стакать, ищем существующий стак
    if (normalized.stackable) {
        for (let i = 0; i < gameState.player.inventory.length; i++) {
            const existing = gameState.player.inventory[i];
            if (existing && 
                existing.name === normalized.name && 
                existing.type === normalized.type &&
                existing.stackable &&
                existing.count < 99) {
                // Для оружия также проверяем одинаковые характеристики
                if (normalized.type === 'weapon') {
                    // Оружие стакается только если полностью идентично (имя, атака, защита, редкость)
                    if (existing.attack === normalized.attack && 
                        existing.defense === normalized.defense &&
                        existing.rarity === normalized.rarity) {
                        const toAdd = Math.min(normalized.count || 1, 99 - existing.count);
                        existing.count += toAdd;
                        const remaining = (normalized.count || 1) - toAdd;
                        if (remaining > 0) {
                            normalized.count = remaining;
                            return addItemToInventory(normalized);
                        }
                        return true;
                    }
                } else {
                    // Для остальных предметов просто по имени и типу
                    const toAdd = Math.min(normalized.count || 1, 99 - existing.count);
                    existing.count += toAdd;
                    const remaining = (normalized.count || 1) - toAdd;
                    if (remaining > 0) {
                        normalized.count = remaining;
                        return addItemToInventory(normalized);
                    }
                    return true;
                }
            }
        }
    }
    
    // Если не нашли стак или предмет не стакается, добавляем новый слот
    if (gameState.player.inventory.length < 50) {
        gameState.player.inventory.push(normalized);
        return true;
    }
    return false; // Инвентарь полон
}

function professionXpNeededForLevel(conf, level) {
    const base = conf.baseXpNeeded || 50;
    return Math.floor(base * Math.pow(PROFESSION_XP_MULT, Math.max(0, level)));
}

function gainProfessionXp(key, amount) {
    const conf = professionsConfig[key];
    if (!conf) return;
    const prof = gameState.player.professions[key];
    if (!prof) return;
    const maxLvl = typeof conf.maxLevel === 'number' ? conf.maxLevel : PROFESSION_MAX_LEVEL;
    if (prof.level >= maxLvl) return;
    prof.xp += amount;
    while (prof.xp >= prof.xpNeeded && prof.level < maxLvl) {
        prof.xp -= prof.xpNeeded;
        prof.level += 1;
        prof.xpNeeded = professionXpNeededForLevel(conf, prof.level);
        addLog(`🛠️ Профессия "${conf.name}" повышена до LV.${prof.level}`);
    }
}

// Интро перед созданием персонажа
function showIntro() {
    const intro = document.getElementById('introScreen');
    const creation = document.getElementById('characterCreation');
    const game = document.getElementById('gameScreen');
    const outro = document.getElementById('outroScreen');
    if (intro) intro.classList.remove('hidden');
    if (creation) creation.classList.add('hidden');
    if (game) game.classList.add('hidden');
    if (outro) outro.classList.add('hidden');
    const btn = document.getElementById('introContinueBtn');
    if (btn) btn.addEventListener('click', leaveIntro, { once: true });
    if (typeof music !== 'undefined' && music.intro) music.intro();
}

function leaveIntro() {
    const intro = document.getElementById('introScreen');
    if (intro) intro.classList.add('hidden');
    if (typeof sfx !== 'undefined' && sfx.resume) sfx.resume();
    if (typeof music !== 'undefined' && music.resume) music.resume();
    showCharacterCreation();
}

// Показать экран создания персонажа
function showCharacterCreation() {
    document.getElementById('characterCreation').classList.remove('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    const intro = document.getElementById('introScreen');
    if (intro) intro.classList.add('hidden');
    renderClassSelection();
    setupCharacterCreationListeners();
}

// Показать игровой экран
function showGameScreen() {
    document.getElementById('characterCreation').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    const o = document.getElementById('outroScreen');
    if (o) o.classList.add('hidden');
}

// Outro при смерти
function showOutro() {
    stopAutoFight();
    if (typeof music !== 'undefined' && music.gameStop) music.gameStop();
    const game = document.getElementById('gameScreen');
    const outro = document.getElementById('outroScreen');
    if (game) game.classList.add('hidden');
    if (outro) outro.classList.remove('hidden');
    if (typeof music !== 'undefined' && music.outro) music.outro();
    const btn = document.getElementById('outroRestartBtn');
    if (btn) btn.addEventListener('click', () => location.reload(), { once: true });
}

// Рендер выбора класса
function renderClassSelection() {
    const container = document.getElementById('classSelection');
    container.innerHTML = '';
    
    Object.keys(characterClasses).forEach(classKey => {
        const classData = characterClasses[classKey];
        const art = classArt[classKey];
        const card = document.createElement('div');
        card.className = 'class-card';
        card.dataset.class = classKey;
        card.innerHTML = `
            <div class="class-icon">
                ${art ? `<img src="${art}" alt="" class="class-portrait" onerror="this.style.display='none';var s=this.nextElementSibling;s&&(s.style.display='block')" onload="var s=this.nextElementSibling;s&&(s.style.display='none')" /><span class="class-icon-fallback" style="display:none">${classData.icon}</span>` : `<span class="class-icon-fallback">${classData.icon}</span>`}
            </div>
            <div class="class-name">${classData.name}</div>
        `;
        card.addEventListener('click', () => selectClass(classKey));
        container.appendChild(card);
    });
}

// Выбор класса
let selectedClass = null;
function selectClass(classKey) {
    selectedClass = classKey;
    const classData = characterClasses[classKey];
    
    // Обновление UI
    document.querySelectorAll('.class-card').forEach(card => {
        card.classList.remove('selected');
    });
    document.querySelector(`[data-class="${classKey}"]`).classList.add('selected');
    
    // Портрет в превью
    const prevEl = document.getElementById('classPreviewPortrait');
    if (prevEl) {
        const art = classArt[classKey];
        const icon = classData.icon || '⚔️';
        prevEl.innerHTML = art
            ? `<img src="${art}" alt="" class="class-preview-img" onerror="this.style.display='none';var s=this.nextElementSibling;s&&(s.style.display='block')" onload="var s=this.nextElementSibling;s&&(s.style.display='none')" /><span class="class-preview-fallback" style="display:none">${icon}</span>`
            : `<span class="class-preview-fallback">${icon}</span>`;
    }
    document.getElementById('classDescription').textContent = classData.description;
    
    const statsContainer = document.getElementById('classStats');
    const isBez = classKey === 'bezklass';
    const luckLabel = isBez ? 'Проклятие удачи' : 'Удача';
    const luckValue = isBez ? 'MAX' : (classData.stats.luck ?? 0);
    statsContainer.innerHTML = `
        <div class="stat-preview">
            <span>HP:</span>
            <span>${classData.stats.maxHP}</span>
        </div>
        <div class="stat-preview">
            <span>Атака:</span>
            <span>${classData.stats.attack}</span>
        </div>
        <div class="stat-preview">
            <span>Защита:</span>
            <span>${classData.stats.defense}</span>
        </div>
        <div class="stat-preview">
            <span>Крит. шанс:</span>
            <span>${classData.stats.critChance}%</span>
        </div>
        <div class="stat-preview">
            <span>${luckLabel}:</span>
            <span>${luckValue}</span>
        </div>
    `;
    
    // Активировать кнопку создания
    document.getElementById('createCharacterBtn').disabled = false;
}

// Настройка слушателей создания персонажа
function setupCharacterCreationListeners() {
    document.getElementById('createCharacterBtn').addEventListener('click', createCharacter);
    document.getElementById('charNameInput').addEventListener('input', (e) => {
        document.getElementById('createCharacterBtn').disabled = !e.target.value || !selectedClass;
    });
}

// Создание персонажа
function createCharacter() {
    const name = document.getElementById('charNameInput').value.trim();
    if (!name || !selectedClass) return;
    
    const classData = characterClasses[selectedClass];
    
    gameState.player.name = name;
    gameState.player.class = selectedClass;
    gameState.player.maxHP = classData.stats.maxHP;
    gameState.player.hp = classData.stats.maxHP;
    gameState.player.attack = classData.stats.attack;
    gameState.player.defense = classData.stats.defense;
    gameState.player.critChance = classData.stats.critChance;
    // Для всех классов удача обычная, кроме Безклассового (там "Проклятие удачи: MAX", не прокачивается)
    gameState.player.luck = selectedClass === 'bezklass' ? 0 : (classData.stats.luck ?? 0);
    gameState.player.skills = {};
    
    // Инициализация навыков
    Object.keys(classData.skills).forEach(skillKey => {
        gameState.player.skills[skillKey] = {
            ...classData.skills[skillKey],
            currentCooldown: 0,
            passive: classData.skills[skillKey].passive ?? false,
            xp: classData.skills[skillKey].xp ?? 0,
            xpNeeded: classData.skills[skillKey].xpNeeded ?? 0
        };
    });
    
    gameState.characterCreated = true;
    saveGame();
    showGameScreen();
    initGameScreen();
    if (gameState.player.class !== 'bezklass') showTutorial();
}

function showTutorial() {
    const modal = document.getElementById('tutorialModal');
    const title = document.getElementById('tutorialTitle');
    const content = document.getElementById('tutorialContent');
    const btn = document.getElementById('tutorialCloseBtn');
    if (!modal || !content || !btn) return;
    const cls = characterClasses[gameState.player.class];
    const className = cls ? cls.name : gameState.player.class;
    title.textContent = '📘 Краткое обучение';
    content.innerHTML = `
        <p><strong>${gameState.player.name}</strong>, вы — <strong>${className}</strong>.</p>
        <ul>
            <li><strong>Подземелье:</strong> кнопки «Атака», «Автобой», «Сбежать». Навыки — во вкладке «Навыки» панели «Персонаж».</li>
            <li><strong>Город:</strong> выбирайте локации на карте (оружие, броня, аптека, гильдия, банк и др.). Квесты — в панели справа.</li>
            <li><strong>Характеристики:</strong> кнопка «Прокачка» в панели «Персонаж».</li>
        </ul>
        <p>Удачи в Эйзергейте!</p>
    `;
    modal.classList.remove('hidden');
    btn.onclick = () => {
        modal.classList.add('hidden');
        btn.onclick = null;
    };
}

// Инициализация игрового экрана
function initGameScreen() {
    updateUI();
    setupEventListeners();
    renderCityMap();
    renderLocationList();
    renderSkills();
    renderInventory();
    initQuests();
    renderQuests('active');
    // Рендерим статистику только если игрок создан и элемент существует
    if (gameState.characterCreated && document.getElementById('statisticsList')) {
        try {
            renderStatistics();
        } catch (e) {
            console.error('Ошибка при рендеринге статистики:', e);
        }
    }
    
    initLivingNpcs();
    renderChatMessages();
    setInterval(tickLivingNpcs, 8000);
    setInterval(chatNpcTick, 5000);
    // Автосохранение
    setInterval(saveGame, 10000);
    if (typeof music !== 'undefined' && music.gameStart) music.gameStart();
}

// Настройка обработчиков событий
function setupEventListeners() {
    document.getElementById('toggleAutoFight').addEventListener('click', toggleAutoFight);
    document.getElementById('manualFight').addEventListener('click', manualFight);
    const fleeBtn = document.getElementById('fleeCombatBtn');
    if (fleeBtn) fleeBtn.addEventListener('click', fleeCombat);
    const usePotionBtn = document.getElementById('usePotionBtn');
    if (usePotionBtn) usePotionBtn.addEventListener('click', openCombatPotionSelect);

    // Проверка состояния отдыха при загрузке
    if (gameState.restState && gameState.restState.isResting) {
        // Если игрок не в городе, останавливаем отдых
        if (gameState.currentLocation !== 'city') {
            if (gameState.restState.restInterval) {
                clearInterval(gameState.restState.restInterval);
            }
            gameState.restState.isResting = false;
            gameState.restState.restInterval = null;
        }
    }
    
    // Админ‑панель
    const adminFloat = document.getElementById('adminFloatBtn');
    const adminClose = document.getElementById('adminCloseBtn');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    const adminPasswordInput = document.getElementById('adminPassword');
    const adminAddGoldBtn = document.getElementById('adminAddGoldBtn');
    const adminAddXpBtn = document.getElementById('adminAddXpBtn');
    const adminHealBtn = document.getElementById('adminHealBtn');

    if (adminFloat) adminFloat.addEventListener('click', openAdminPanel);
    if (adminClose) adminClose.addEventListener('click', closeAdminPanel);
    if (adminLoginBtn) adminLoginBtn.addEventListener('click', handleAdminLogin);
    if (adminLogoutBtn) adminLogoutBtn.addEventListener('click', adminLogout);
    if (adminAddGoldBtn) adminAddGoldBtn.addEventListener('click', adminAddGold);
    if (adminAddXpBtn) adminAddXpBtn.addEventListener('click', adminAddXp);
    if (adminHealBtn) adminHealBtn.addEventListener('click', adminHealPlayer);
    if (adminPasswordInput) {
        adminPasswordInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleAdminLogin();
            }
        });
    }
    const returnBtn = document.getElementById('returnToCityBtn');
    if (returnBtn) returnBtn.addEventListener('click', returnToCityFromDungeon);
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('encyclopediaClose')?.addEventListener('click', () => {
        document.getElementById('encyclopediaModal').classList.add('hidden');
    });
    
    // Обработчики вкладок энциклопедии
    ['encyclopediaTabClasses', 'encyclopediaTabMobs', 'encyclopediaTabBosses'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            const tab = btn.getAttribute('data-tab');
            btn.addEventListener('click', () => setEncyclopediaTab(tab));
        }
    });
    
    // Обработчики подвкладок мобов
    ['encyclopediaSubtabNormal', 'encyclopediaSubtabElite'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            const subtab = btn.getAttribute('data-subtab');
            btn.addEventListener('click', () => setMobSubtab(subtab));
        }
    });
    document.getElementById('itemInspectClose')?.addEventListener('click', closeItemInspect);
    document.getElementById('resetSaveBtn')?.addEventListener('click', resetSave);
    // Экипировка: клик по слотам открывает осмотр
    document.querySelectorAll('.equip-slot').forEach(el => {
        el.addEventListener('click', () => {
            const slot = el.getAttribute('data-slot');
            if (slot) openEquipmentInspect(slot);
        });
    });
    // Подвкладки персонажа: Профессии, Навыки, Инвентарь, Экипировка
    ['characterTabBtnStatistics', 'characterTabBtnSkills', 'characterTabBtnInventory', 'characterTabBtnEquipment', 'characterTabBtnQuests'].forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const tab = btn.getAttribute('data-tab');
        btn.addEventListener('click', () => setCharacterTab(tab));
    });
    
    // Вкладки в модальном окне
    ['characterTabModalBtnProfessions', 'characterTabModalBtnSkills', 'characterTabModalBtnInventory', 'characterTabModalBtnEquipment', 'characterTabModalBtnQuests'].forEach(id => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const tab = btn.getAttribute('data-tab');
        btn.addEventListener('click', () => {
            const tabs = ['professions', 'skills', 'inventory', 'equipment', 'quests'];
            tabs.forEach(t => {
                const b = document.getElementById('characterTabModalBtn' + t.charAt(0).toUpperCase() + t.slice(1));
                const p = document.getElementById('characterTabModal' + t.charAt(0).toUpperCase() + t.slice(1));
                if (b) b.classList.toggle('active', t === tab);
                if (p) p.classList.toggle('active', t === tab);
            });
            renderCharacterTabContent(tab);
        });
    });
    
    // Закрытие модального окна вкладок
    const characterTabsModalClose = document.getElementById('characterTabsModalClose');
    if (characterTabsModalClose) {
        characterTabsModalClose.addEventListener('click', closeCharacterTabsModal);
    }
    
    // Закрытие по клику вне модального окна
    const characterTabsModal = document.getElementById('characterTabsModal');
    if (characterTabsModal) {
        characterTabsModal.addEventListener('click', (e) => {
            if (e.target === characterTabsModal) {
                closeCharacterTabsModal();
            }
        });
    }
    
    // Закрытие всех модальных окон по клику на фон
    const modals = [
        { 
            id: 'chatModal', 
            closeFn: () => document.getElementById('chatModal').classList.add('hidden') 
        },
        { 
            id: 'locationModal', 
            closeFn: closeModal 
        },
        { 
            id: 'encyclopediaModal', 
            closeFn: () => document.getElementById('encyclopediaModal').classList.add('hidden') 
        },
        { 
            id: 'inventoryModal', 
            closeFn: () => {
                const modal = document.getElementById('inventoryModal');
                if (modal) modal.classList.add('hidden');
            }
        },
        { 
            id: 'statsModal', 
            closeFn: () => {
                const modal = document.getElementById('statsModal');
                if (modal) modal.classList.add('hidden');
            }
        },
        { 
            id: 'adminModal', 
            closeFn: closeAdminPanel 
        },
        { 
            id: 'tutorialModal', 
            closeFn: () => {
                const modal = document.getElementById('tutorialModal');
                if (modal) modal.classList.add('hidden');
            }
        },
        { 
            id: 'itemInspectModal', 
            closeFn: closeItemInspect 
        }
    ];
    
    modals.forEach(({ id, closeFn }) => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.addEventListener('click', (e) => {
                // Закрываем только если клик был именно на фон модального окна (не на его содержимое)
                if (e.target === modal) {
                    closeFn();
                }
            });
        }
    });
    
    // Убеждаемся, что обработчики закрытия для кнопок установлены
    const inventoryClose = document.getElementById('inventoryClose');
    if (inventoryClose) {
        inventoryClose.addEventListener('click', () => {
            document.getElementById('inventoryModal').classList.add('hidden');
        });
    }
    
    const statsClose = document.getElementById('statsClose');
    if (statsClose) {
        statsClose.addEventListener('click', () => {
            document.getElementById('statsModal').classList.add('hidden');
        });
    }
    
    const tutorialCloseBtn = document.getElementById('tutorialCloseBtn');
    if (tutorialCloseBtn) {
        tutorialCloseBtn.addEventListener('click', () => {
            document.getElementById('tutorialModal').classList.add('hidden');
        });
    }
    
    // Чат (плавающая иконка + модальное окно)
    const chatFloat = document.getElementById('chatFloatBtn');
    const chatClose = document.getElementById('chatCloseBtn');
    const chatSend = document.getElementById('chatSendBtn');
    const chatInput = document.getElementById('chatInput');
    if (chatFloat) chatFloat.addEventListener('click', openChat);
    if (chatClose) chatClose.addEventListener('click', () => document.getElementById('chatModal').classList.add('hidden'));
    if (chatSend && chatInput) {
        chatSend.addEventListener('click', () => { const v = chatInput.value.trim(); if (v) sendChatMessage(v); });
        chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const v = chatInput.value.trim(); if (v) sendChatMessage(v); } });
    }
}

function resetSave() {
    if (!confirm('Сбросить сохранение? Персонаж будет удалён.')) return;
    try {
        localStorage.removeItem('saoRPG_save');
    } catch (e) {
        // ignore
    }
    location.reload();
}

// ===== Системный администратор =====

function openAdminPanel() {
    const modal = document.getElementById('adminModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const passwordInput = document.getElementById('adminPassword');
    const msg = document.getElementById('adminMessage');
    if (msg) {
        msg.textContent = '';
        msg.classList.remove('error', 'success');
    }

    updateAdminPanelView();

    if (gameState.admin?.loggedIn) {
        const goldField = document.getElementById('adminGoldAmount');
        if (goldField) goldField.focus();
    } else if (passwordInput) {
        passwordInput.focus();
    }
}

function closeAdminPanel() {
    const modal = document.getElementById('adminModal');
    if (!modal) return;
    modal.classList.add('hidden');
}

function updateAdminPanelView() {
    const statusEl = document.getElementById('adminStatus');
    const loginSection = document.getElementById('adminLoginSection');
    const controlsSection = document.getElementById('adminControls');
    const usernameLabel = document.getElementById('adminUsernameLabel');
    const playerNameEl = document.getElementById('adminPlayerName');
    const playerLevelEl = document.getElementById('adminPlayerLevel');
    const playerGoldEl = document.getElementById('adminPlayerGold');
    const playerHpEl = document.getElementById('adminPlayerHP');

    const loggedIn = !!(gameState.admin && gameState.admin.loggedIn);

    if (statusEl) {
        statusEl.textContent = loggedIn
            ? 'Статус: администратор вошёл.'
            : 'Статус: вход не выполнен.';
    }

    if (loginSection) loginSection.classList.toggle('hidden', loggedIn);
    if (controlsSection) controlsSection.classList.toggle('hidden', !loggedIn);

    if (loggedIn) {
        if (usernameLabel) usernameLabel.textContent = gameState.admin.username || ADMIN_ACCOUNT.login;
        if (playerNameEl) playerNameEl.textContent = gameState.player.name || 'Без имени';
        if (playerLevelEl) playerLevelEl.textContent = gameState.player.level;
        if (playerGoldEl) playerGoldEl.textContent = formatCurrency(gameState.player.gold);
        if (playerHpEl) {
            const effMax = getEffectiveMaxHP();
            playerHpEl.textContent = gameState.player.hp + '/' + effMax;
        }
    }
}

function handleAdminLogin() {
    const loginInput = document.getElementById('adminLogin');
    const passwordInput = document.getElementById('adminPassword');
    const msg = document.getElementById('adminMessage');

    const login = (loginInput?.value || '').trim();
    const pass = passwordInput?.value || '';

    if (login === ADMIN_ACCOUNT.login && pass === ADMIN_ACCOUNT.password) {
        gameState.admin = gameState.admin || {};
        gameState.admin.loggedIn = true;
        gameState.admin.username = login;
        if (passwordInput) passwordInput.value = '';
        if (msg) {
            msg.textContent = 'Успешный вход.';
            msg.classList.remove('error');
            msg.classList.add('success');
        }
        updateAdminPanelView();
        saveGame();
    } else {
        if (msg) {
            msg.textContent = 'Неверный логин или пароль.';
            msg.classList.remove('success');
            msg.classList.add('error');
        }
    }
}

function adminLogout() {
    if (!gameState.admin) gameState.admin = { loggedIn: false, username: '' };
    gameState.admin.loggedIn = false;
    gameState.admin.username = '';
    const msg = document.getElementById('adminMessage');
    if (msg) {
        msg.textContent = 'Вы вышли из аккаунта администратора.';
        msg.classList.remove('error');
        msg.classList.add('success');
    }
    updateAdminPanelView();
    saveGame();
}

function adminEnsureLoggedIn() {
    if (gameState.admin && gameState.admin.loggedIn) return true;
    const msg = document.getElementById('adminMessage');
    if (msg) {
        msg.textContent = 'Сначала войдите как администратор.';
        msg.classList.remove('success');
        msg.classList.add('error');
    }
    return false;
}

function adminAddGold() {
    if (!adminEnsureLoggedIn()) return;
    const input = document.getElementById('adminGoldAmount');
    const msg = document.getElementById('adminMessage');
    const raw = input ? parseInt(input.value, 10) : NaN;
    const amount = Number.isFinite(raw) ? raw : 0;
    if (amount <= 0) {
        if (msg) {
            msg.textContent = 'Введите положительное количество Колл.';
            msg.classList.remove('success');
            msg.classList.add('error');
        }
        return;
    }

    gameState.player.gold += amount;
    addLog(`🛠 Админ добавил игроку ${formatCurrency(amount)} Колл.`);
    updateUI();
    updateAdminPanelView();
    saveGame();

    if (msg) {
        msg.textContent = `Добавлено ${formatCurrency(amount)} Колл.`;
        msg.classList.remove('error');
        msg.classList.add('success');
    }
}

function adminAddXp() {
    if (!adminEnsureLoggedIn()) return;
    const input = document.getElementById('adminXpAmount');
    const msg = document.getElementById('adminMessage');
    const raw = input ? parseInt(input.value, 10) : NaN;
    const amount = Number.isFinite(raw) ? raw : 0;
    if (amount <= 0) {
        if (msg) {
            msg.textContent = 'Введите положительное количество опыта.';
            msg.classList.remove('success');
            msg.classList.add('error');
        }
        return;
    }

    gameState.player.xp += amount;
    addLog(`🛠 Админ добавил игроку ${amount} опыта.`);
    checkLevelUp();
    updateUI();
    updateAdminPanelView();
    saveGame();

    if (msg) {
        msg.textContent = `Добавлено ${amount} опыта.`;
        msg.classList.remove('error');
        msg.classList.add('success');
    }
}

function adminHealPlayer() {
    if (!adminEnsureLoggedIn()) return;
    const effMax = getEffectiveMaxHP();
    gameState.player.hp = effMax;
    addLog('🛠 Админ полностью восстановил здоровье игрока.');
    updateUI();
    updateAdminPanelView();
    saveGame();

    const msg = document.getElementById('adminMessage');
    if (msg) {
        msg.textContent = 'Здоровье полностью восстановлено.';
        msg.classList.remove('error');
        msg.classList.add('success');
    }
}

// ——— Живые НПС ———
function createLivingNpc(name, classKey) {
    const cc = characterClasses[classKey];
    const base = cc?.stats || { maxHP: 100, attack: 10, defense: 5, critChance: 5 };
    const level = 1 + Math.floor(Math.random() * 5);
    const mult = 1 + (level - 1) * 0.2;
    const knowledgeKeys = Object.keys(KNOWLEDGE_REPLIES);
    const knowledge = [];
    const n = Math.min(4, 2 + Math.floor(Math.random() * 3));
    const used = new Set();
    while (knowledge.length < n) {
        const k = knowledgeKeys[Math.floor(Math.random() * knowledgeKeys.length)];
        if (!used.has(k)) { used.add(k); knowledge.push(k); }
    }
    const story = NPC_STORY_TEMPLATES[Math.floor(Math.random() * NPC_STORY_TEMPLATES.length)];
    return {
        id: 'living_npc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9),
        name,
        class: classKey,
        level,
        xp: 0,
        xpNeeded: Math.floor(100 * Math.pow(1.5, level - 1)),
        hp: Math.floor((base.maxHP || 100) * mult),
        maxHP: Math.floor((base.maxHP || 100) * mult),
        attack: Math.floor((base.attack || 10) * mult),
        defense: Math.floor((base.defense || 5) * mult),
        critChance: base.critChance || 5,
        equipment: { weapon: null, armor: null, accessory: null },
        inventory: [],
        gold: 50 + level * 20,
        state: 'idle',
        location: 'city',
        knowledge,
        story,
        lastActionAt: 0,
        skills: {},
        recentEvents: []
    };
}

function npcAddRecentEvent(npc, text) {
    if (!npc) return;
    if (!Array.isArray(npc.recentEvents)) npc.recentEvents = [];
    npc.recentEvents.push(String(text).slice(0, 120));
    while (npc.recentEvents.length > 10) npc.recentEvents.shift();
}

function initLivingNpcs() {
    if (gameState.livingNpcs.length > 0) return;
    const names = [...NPCS_JAPANESE_NAMES].sort(() => Math.random() - 0.5);
    const count = Math.min(14, names.length);
    for (let i = 0; i < count; i++) {
        const classKey = LIVING_NPC_CLASS_KEYS[Math.floor(Math.random() * LIVING_NPC_CLASS_KEYS.length)];
        gameState.livingNpcs.push(createLivingNpc(names[i], classKey));
    }
    for (let j = 0; j < 4; j++) addNpcToNpcChat();
    saveGame();
}

function npcCombat(npc, mob) {
    let npcHp = npc.hp;
    let mobHp = mob.hp;
    let atk = npc.attack;
    let def = npc.defense;
    if (npc.equipment?.weapon) atk += npc.equipment.weapon.attack || 0;
    if (npc.equipment?.armor) def += npc.equipment.armor.defense || 0;
    if (npc.equipment?.accessory) { atk += npc.equipment.accessory.attack || 0; def += npc.equipment.accessory.defense || 0; }
    const crit = npc.critChance || 5;
    while (mobHp > 0 && npcHp > 0) {
        let dmg = Math.max(1, atk - mob.defense);
        if (Math.random() * 100 < crit) dmg = Math.floor(dmg * 2);
        mobHp -= dmg;
        if (mobHp <= 0) break;
        const mdmg = Math.max(1, mob.attack - def);
        npcHp -= mdmg;
    }
    const win = mobHp <= 0;
    npc.hp = Math.max(0, npcHp);
    if (win) {
        npc.xp += mob.xpReward || 10;
        npc.gold += mob.goldReward || 5;
        npcAddRecentEvent(npc, 'Охотился на ' + (mob.name || 'моба'));
        const loot = mob.loot || [];
        loot.forEach(entry => {
            if (Math.random() * 100 < (entry.chance || 30)) {
                const item = generateLootItem(entry.item, entry.rarity || 'common');
                npc.inventory.push(item);
            }
        });
    }
    return win;
}

function npcLevelUp(npc) {
    if (npc.xp < npc.xpNeeded) return;
    npc.xp -= npc.xpNeeded;
    npc.level++;
    npc.xpNeeded = Math.floor(100 * Math.pow(1.5, npc.level - 1));
    npcAddRecentEvent(npc, 'Поднял уровень до ' + npc.level);
    const cc = characterClasses[npc.class];
    const base = cc?.stats || { maxHP: 100, attack: 10, defense: 5, critChance: 5 };
    const mult = 1 + (npc.level - 1) * 0.2;
    npc.maxHP = Math.floor((base.maxHP || 100) * mult);
    npc.hp = npc.maxHP;
    npc.attack = Math.floor((base.attack || 10) * mult);
    npc.defense = Math.floor((base.defense || 5) * mult);
}

function npcMaybeEquip(npc) {
    const inv = npc.inventory;
    for (let i = 0; i < inv.length; i++) {
        const it = inv[i];
        if (!it || !it.type) continue;
        if (it.type === 'weapon' && !npc.equipment.weapon) {
            npc.equipment.weapon = it;
            inv.splice(i, 1);
            npcAddRecentEvent(npc, 'Надел ' + (it.name || 'оружие'));
            return;
        }
        if (it.type === 'armor' && !npc.equipment.armor) {
            npc.equipment.armor = it;
            inv.splice(i, 1);
            npcAddRecentEvent(npc, 'Надел ' + (it.name || 'броню'));
            return;
        }
        if (it.type === 'accessory' && !npc.equipment.accessory) {
            npc.equipment.accessory = it;
            inv.splice(i, 1);
            npcAddRecentEvent(npc, 'Надел ' + (it.name || 'аксессуар'));
            return;
        }
    }
}

function npcHunt(npc) {
    const floor = dungeonFloors[0];
    if (!floor || !floor.mobs || !floor.mobs.length) return;
    const mobKey = floor.mobs[Math.floor(Math.random() * floor.mobs.length)];
    const mobData = mobDatabase[mobKey];
    if (!mobData) return;
    const lvl = npc.level;
    const mult = 1 + (lvl - 1) * 0.3;
    const mob = {
        ...mobData,
        hp: Math.floor(mobData.baseHP * mult),
        maxHP: Math.floor(mobData.baseHP * mult),
        attack: Math.floor(mobData.baseAttack * mult),
        defense: Math.floor(mobData.baseDefense * mult),
        goldReward: Math.floor(mobData.goldReward * mult),
        xpReward: Math.floor(mobData.xpReward * mult),
        loot: mobData.loot || []
    };
    const win = npcCombat(npc, mob);
    if (win) {
        npcLevelUp(npc);
        npcMaybeEquip(npc);
    }
    npc.lastActionAt = Date.now();
}

function npcMaybeSell(npc) {
    if (npc.inventory.length === 0) return;
    const idx = Math.floor(Math.random() * npc.inventory.length);
    const it = npc.inventory[idx];
    if (!it) return;
    const val = (it.value != null ? it.value : it.price) || 10;
    npc.gold += Math.max(5, Math.floor(val * 0.5));
    npc.inventory.splice(idx, 1);
    npcAddRecentEvent(npc, 'Продал лут');
    npc.lastActionAt = Date.now();
}

function tickLivingNpcs() {
    if (!gameState.characterCreated || !gameState.livingNpcs.length) return;
    const now = Date.now();
    const npcs = gameState.livingNpcs;
    const acted = [];
    for (let i = 0; i < Math.min(2, npcs.length); i++) {
        const n = npcs[Math.floor(Math.random() * npcs.length)];
        if (acted.includes(n.id)) continue;
        acted.push(n.id);
        const r = Math.random();
        if (n.state === 'idle') {
            if (r < 0.4) { n.state = 'hunting'; npcHunt(n); n.state = 'idle'; }
            else if (r < 0.55 && n.inventory.length > 0) { n.state = 'selling'; npcMaybeSell(n); n.state = 'idle'; }
        } else if (n.state === 'hunting') {
            npcHunt(n);
            n.state = 'idle';
        } else if (n.state === 'selling') {
            npcMaybeSell(n);
            n.state = 'idle';
        }
    }
    if (Math.random() < 0.6 && npcs.length >= 2) {
        addNpcToNpcChat();
        if (npcs.length >= 4 && Math.random() < 0.5) addNpcToNpcChat();
    }
    saveGame();
}

function chatNpcTick() {
    if (!gameState.characterCreated || !gameState.livingNpcs?.length) return;
    const npcs = gameState.livingNpcs;
    if (npcs.length < 2) return;
    if (Math.random() < 0.7) addNpcToNpcChat();
    else if (Math.random() < 0.4 && npcs.length >= 4) addNpcToNpcChat();
}

// ——— Чат ———
function addChatMessage(from, fromName, text) {
    const chat = gameState.chat;
    if (!chat.messages) chat.messages = [];
    chat.messages.push({
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9),
        from,
        fromName: fromName || (from === 'player' ? gameState.player.name : (gameState.livingNpcs.find(n => n.id === from)?.name || 'НПС')),
        text,
        at: Date.now()
    });
    while (chat.messages.length > 200) chat.messages.shift();
    renderChatMessages();
}

function getRecentChatForAi() {
    const chat = gameState.chat;
    const msgs = (chat && chat.messages) ? chat.messages : [];
    return msgs.slice(-20).map(m => ({
        from: m.from,
        fromName: m.fromName || (m.from === 'player' ? gameState.player?.name : 'НПС'),
        text: m.text
    }));
}

function npcContextForAi(npc) {
    if (!npc) return null;
    return {
        id: npc.id,
        name: npc.name,
        class: npc.class,
        level: npc.level,
        story: npc.story,
        knowledge: npc.knowledge,
        recentEvents: npc.recentEvents
    };
}

// AI функции удалены - используем только локальные диалоги

function processPlayerMessageTemplate(text) {
    const t = text.toLowerCase();
    const topics = Object.keys(KNOWLEDGE_REPLIES);
    const known = gameState.livingNpcs.filter(n => n.knowledge && n.knowledge.length > 0);
    for (const topic of topics) {
        if (!t.includes(topic)) continue;
        const pool = known.filter(n => n.knowledge.includes(topic));
        if (!pool.length) continue;
        const npc = pool[Math.floor(Math.random() * pool.length)];
        const replies = KNOWLEDGE_REPLIES[topic];
        const msg = replies[Math.floor(Math.random() * replies.length)];
        addChatMessage(npc.id, npc.name, msg);
        return;
    }
    const fallback = [
        'Не уверен, что знаю ответ. Спроси кого-нибудь ещё или попробуй уточнить.',
        'Тут много всего — подземелье, гильдия, магазины. Уточни, о чём речь.',
        'Попробуй спросить про подземелье, мобов, гильдию, оружие или зелья.'
    ];
    const who = known[Math.floor(Math.random() * known.length)];
    if (who) addChatMessage(who.id, who.name, fallback[Math.floor(Math.random() * fallback.length)]);
}

function processPlayerMessage(text) {
    // Используем только локальные диалоги, без AI
    processPlayerMessageTemplate(text);
}

function tryNpcReply(npc, text) {
    const topic = npc.knowledge.find(k => text.toLowerCase().includes(k));
    if (!topic) return false;
    const replies = KNOWLEDGE_REPLIES[topic];
    if (!replies || !replies.length) return false;
    addChatMessage(npc.id, npc.name, replies[Math.floor(Math.random() * replies.length)]);
    return true;
}

function addNpcToNpcChatTemplate() {
    // Используется как fallback, но теперь addNpcToNpcChat всегда использует локальные диалоги
    addNpcToNpcChat();
}

function addNpcToNpcChat() {
    // Используем только локальные диалоги, без AI
    const npcs = gameState.livingNpcs;
    if (!npcs.length) return;
    
    // 30% шанс на одиночное сообщение, 70% на диалог
    if (npcs.length === 1 || Math.random() < 0.3) {
        const n = npcs[Math.floor(Math.random() * npcs.length)];
        if (NPC_AMBIENT_MESSAGES && NPC_AMBIENT_MESSAGES.length) {
            const msg = NPC_AMBIENT_MESSAGES[Math.floor(Math.random() * NPC_AMBIENT_MESSAGES.length)];
            addChatMessage(n.id, n.name, msg);
        } else {
            const story = n.story || 'Прошлое покрыто туманом. Теперь только подземелье и город.';
            addChatMessage(n.id, n.name, story);
        }
    } else {
        // Диалог между двумя НПС
        if (NPC_NPC_DIALOGUES && NPC_NPC_DIALOGUES.length) {
            const d = NPC_NPC_DIALOGUES[Math.floor(Math.random() * NPC_NPC_DIALOGUES.length)];
            const a = npcs[Math.floor(Math.random() * npcs.length)];
            let b = npcs[Math.floor(Math.random() * npcs.length)];
            while (b.id === a.id && npcs.length > 1) b = npcs[Math.floor(Math.random() * npcs.length)];
            addChatMessage(a.id, a.name, d.q);
            addChatMessage(b.id, b.name, d.a);
        } else {
            addNpcToNpcChatTemplate();
        }
    }
}

function openChat() {
    const modal = document.getElementById('chatModal');
    if (modal) modal.classList.remove('hidden');
    renderChatMessages();
    const inp = document.getElementById('chatInput');
    if (inp) inp.focus();
}

function sendChatMessage(text) {
    if (!text || !text.trim()) return;
    const sendBtn = document.getElementById('chatSendBtn');
    const chatInput = document.getElementById('chatInput');
    if (sendBtn) sendBtn.disabled = true;
    if (chatInput) chatInput.disabled = true;
    addChatMessage('player', gameState.player.name, text.trim());
    const msg = text.trim();
    if (chatInput) chatInput.value = '';
    processPlayerMessage(msg);
    if (sendBtn) sendBtn.disabled = false;
    if (chatInput) chatInput.disabled = false;
    saveGame();
}

function renderChatMessages() {
    const list = document.getElementById('chatMessagesList');
    if (!list) return;
    const chat = gameState.chat;
    const msgs = (chat && chat.messages) ? chat.messages : [];
    list.innerHTML = msgs.slice(-80).map(m => {
        const isPlayer = m.from === 'player';
        const name = m.fromName || (isPlayer ? gameState.player.name : 'НПС');
        return `<div class="chat-msg ${isPlayer ? 'chat-msg-player' : 'chat-msg-npc'}">
            <span class="chat-msg-name">${escapeHtml(name)}</span>: <span class="chat-msg-text">${escapeHtml(m.text)}</span>
        </div>`;
    }).join('');
    list.scrollTop = list.scrollHeight;
}

function escapeHtml(s) {
    if (!s) return '';
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
}

// Рендер карты города
function renderCityMap() {
    const container = document.getElementById('cityMap');
    container.innerHTML = '';
    
    Object.keys(cityLocations).forEach(locationKey => {
        const location = cityLocations[locationKey];
        const card = document.createElement('div');
        card.className = 'location-card';
        card.innerHTML = `
            <div class="location-icon">${location.icon}</div>
            <div class="location-name">${location.name}</div>
            <div class="location-description">${location.description}</div>
        `;
        card.addEventListener('click', () => openLocation(locationKey));
        container.appendChild(card);
    });
}

// Рендер списка локаций
function renderLocationList() {
    const container = document.getElementById('locationList');
    container.innerHTML = '';
    
    Object.keys(cityLocations).forEach(locationKey => {
        const location = cityLocations[locationKey];
        const btn = document.createElement('button');
        btn.className = 'location-btn';
        btn.innerHTML = `
            <span class="location-btn-icon">${location.icon}</span>
            <span>${location.name}</span>
        `;
        btn.addEventListener('click', () => openLocation(locationKey));
        container.appendChild(btn);
    });
}

// ===== Квесты =====

function initQuests() {
    // Простейший стартовый квест, если ещё ничего нет
    if ((gameState.quests.active?.length || 0) === 0 &&
        (gameState.quests.completed?.length || 0) === 0 &&
        (gameState.quests.failed?.length || 0) === 0) {
        addQuest({
            id: 'intro_hunt_goblins',
            title: 'Первая охота',
            description: 'Победите 5 гоблинов в подземелье.',
            type: 'kill',
            targetMobKey: 'goblin',
            required: 5,
            current: 0,
            source: 'Эйзергейт',
            rewards: { gold: 150, xp: 80 }
        });
    }

    // Таб‑кнопки
    const tabActive = document.getElementById('questsTabActive');
    const tabCompleted = document.getElementById('questsTabCompleted');
    const tabFailed = document.getElementById('questsTabFailed');
    if (tabActive) tabActive.onclick = () => { setQuestsTab('active'); };
    if (tabCompleted) tabCompleted.onclick = () => { setQuestsTab('completed'); };
    if (tabFailed) tabFailed.onclick = () => { setQuestsTab('failed'); };
}

function hasQuest(templateIdOrQuestId) {
    const id = npcQuestTemplates[templateIdOrQuestId]?.id || templateIdOrQuestId;
    const q = gameState.quests || {};
    const inArr = arr => Array.isArray(arr) && arr.some(q => q.id === id);
    return inArr(q.active) || inArr(q.completed) || inArr(q.failed);
}

// Проверка, можно ли сдать квест у НПС
function canTurnInQuestAtNpc(npcQuestTemplateId) {
    if (!npcQuestTemplateId) return false;
    const questId = npcQuestTemplates[npcQuestTemplateId]?.id || npcQuestTemplateId;
    const activeQuest = gameState.quests?.active?.find(q => q.id === questId);
    if (!activeQuest) return false;
    
    // Проверяем, выполнено ли задание
    if (activeQuest.type === 'kill' || activeQuest.type === 'fish' || activeQuest.type === 'fish_rarity') {
        return activeQuest.current >= activeQuest.required;
    } else if (activeQuest.type === 'story') {
        // Story-квесты можно сдавать если они выполнены (статус может быть изменен)
        return activeQuest.status === 'active' && activeQuest.current >= (activeQuest.required || 0);
    }
    return false;
}

// Сдать квест у НПС
function turnInQuestAtNpc(npcQuestTemplateId) {
    if (!npcQuestTemplateId) return;
    const questId = npcQuestTemplates[npcQuestTemplateId]?.id || npcQuestTemplateId;
    const activeQuest = gameState.quests?.active?.find(q => q.id === questId);
    if (!activeQuest) {
        addLog('❌ Задание не найдено!');
        return;
    }
    
    if (!canTurnInQuestAtNpc(npcQuestTemplateId)) {
        addLog('❌ Задание еще не выполнено!');
        return;
    }
    
    completeQuest(questId);
    closeModal();
    renderLocationList();
}

function acceptNpcQuest(templateId) {
    const tpl = npcQuestTemplates[templateId];
    if (!tpl) return;
    if (hasQuest(templateId)) {
        addLog(`📜 Задание уже активно или выполнено.`);
        return;
    }
    // Добавляем подробное описание и инструкции если их нет
    const enhancedQuest = {
        ...tpl,
        detailedDescription: tpl.detailedDescription || getDetailedQuestDescription(tpl),
        instructions: tpl.instructions || getQuestInstructions(tpl)
    };
    addQuest(enhancedQuest);
    renderQuests('active');
    if (document.getElementById('characterTabQuests')?.classList.contains('active')) {
        renderCharacterQuests();
    }
}

function declineNpcQuest(templateId) {
    addLog(`❌ Вы отказались от задания.`);
}

// Генерация подробного описания задания
function getDetailedQuestDescription(quest) {
    if (quest.type === 'kill') {
        const mobName = quest.targetMobKey || 'монстров';
        return `${quest.description}\n\nДля выполнения этого задания вам нужно:\n1. Отправиться в подземелье\n2. Найти и победить ${quest.required} ${mobName}\n3. Вернуться к ${quest.source || 'квестодателю'} для получения награды`;
    } else if (quest.type === 'fish') {
        return `${quest.description}\n\nДля выполнения этого задания вам нужно:\n1. Отправиться на берег или порт\n2. Использовать удочку для ловли рыбы\n3. Поймать необходимое количество рыбы\n4. Вернуться к ${quest.source || 'квестодателю'}`;
    }
    return quest.description;
}

// Генерация инструкций для задания
function getQuestInstructions(quest) {
    if (quest.type === 'kill') {
        return `Идите в подземелье → Выберите этаж с нужными монстрами → Сражайтесь до выполнения цели`;
    } else if (quest.type === 'fish') {
        return `Идите на берег/порт → Экипируйте удочку → Ловите рыбу до выполнения цели`;
    }
    return '';
}

function setQuestsTab(tab) {
    if (typeof sfx !== 'undefined' && sfx.tabSwitch) sfx.tabSwitch();
    ['questsTabActive', 'questsTabCompleted', 'questsTabFailed'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const t = el.getAttribute('data-tab') || (id === 'questsTabActive' ? 'active' : id === 'questsTabCompleted' ? 'completed' : 'failed');
        if (t === tab) el.classList.add('active'); else el.classList.remove('active');
    });
    renderQuests(tab);
}

function setCharacterTab(tab) {
    if (typeof sfx !== 'undefined' && sfx.tabSwitch) sfx.tabSwitch();
    
    // Обновляем основную панель (не модальное окно)
    const mainTabs = ['statistics', 'skills', 'inventory', 'equipment', 'quests'];
    mainTabs.forEach(t => {
        const btn = document.getElementById('characterTabBtn' + t.charAt(0).toUpperCase() + t.slice(1));
        const pane = document.getElementById('characterTab' + t.charAt(0).toUpperCase() + t.slice(1));
        if (btn) btn.classList.toggle('active', t === tab);
        if (pane) pane.classList.toggle('active', t === tab);
    });
    
    // Рендерим контент для основной панели
    renderCharacterTabContent(tab, false);
}

function renderCharacterTabContent(tab, isModal = false) {
    if (tab === 'statistics') {
        renderStatistics(isModal);
    } else if (tab === 'professions') {
        renderProfessions(isModal);
    } else if (tab === 'skills') {
        renderSkills(isModal);
    } else if (tab === 'inventory') {
        if (isModal) {
            renderInventoryModal();
        } else {
            renderInventory();
        }
    } else if (tab === 'equipment') {
        if (isModal) {
            renderEquipmentModal();
        } else {
            renderEquipment();
        }
    } else if (tab === 'quests') {
        if (isModal) {
            renderCharacterQuestsModal();
        } else {
            renderCharacterQuests();
        }
    }
}

function renderInventoryModal() {
    const container = document.getElementById('inventoryGridModal');
    if (!container) return;
    container.innerHTML = '';
    
    for (let i = 0; i < 50; i++) {
        const slot = document.createElement('div');
        slot.className = 'inventory-slot';
        if (gameState.player.inventory[i]) {
            const item = gameState.player.inventory[i];
            const rarityKey = item?.rarity && itemRarity[item.rarity] ? item.rarity : 'common';
            const rarityInfo = itemRarity[rarityKey] || itemRarity.common;
            
            const iconSpan = document.createElement('span');
            iconSpan.textContent = item.icon;
            iconSpan.className = 'inventory-slot-icon';
            slot.appendChild(iconSpan);
            
            if (item.stackable && item.count > 1) {
                const countSpan = document.createElement('span');
                countSpan.className = 'inventory-slot-count';
                countSpan.textContent = item.count;
                slot.appendChild(countSpan);
            }
            
            const hiddenText = getVisibleHiddenText(item);
            slot.title = `${item.name} [${rarityInfo.name}]${item.count > 1 ? ` x${item.count}` : ''}${hiddenText ? `\n${hiddenText}` : ''}`;
            slot.classList.add(rarityInfo.class);
            slot.addEventListener('click', () => openItemInspect(i));
            slot.addEventListener('mouseenter', (e) => showItemTooltip(item, e));
            slot.addEventListener('mousemove', (e) => moveItemTooltip(e));
            slot.addEventListener('mouseleave', () => hideItemTooltip());
        } else {
            slot.classList.add('empty');
        }
        container.appendChild(slot);
    }
}

function renderEquipmentModal() {
    const eq = gameState.player.equipment || {};
    const slots = {
        weapon: document.getElementById('equipWeaponModal'),
        armor: document.getElementById('equipArmorModal'),
        ring1: document.getElementById('equipRing1Modal'),
        ring2: document.getElementById('equipRing2Modal'),
        necklace: document.getElementById('equipNecklaceModal'),
        bracelet1: document.getElementById('equipBracelet1Modal'),
        bracelet2: document.getElementById('equipBracelet2Modal'),
        earring1: document.getElementById('equipEarring1Modal'),
        earring2: document.getElementById('equipEarring2Modal')
    };
    
    if (eq.weapon) {
        slots.weapon.textContent = eq.weapon.icon;
        slots.weapon.title = eq.weapon.name;
        slots.weapon.style.cursor = 'pointer';
        slots.weapon.onclick = () => openEquipmentInspect('weapon');
    } else {
        slots.weapon.textContent = '-';
        slots.weapon.title = '';
        slots.weapon.style.cursor = 'default';
        slots.weapon.onclick = null;
    }
    
    if (eq.armor) {
        slots.armor.textContent = eq.armor.icon;
        slots.armor.title = eq.armor.name;
        slots.armor.style.cursor = 'pointer';
        slots.armor.onclick = () => openEquipmentInspect('armor');
    } else {
        slots.armor.textContent = '-';
        slots.armor.title = '';
        slots.armor.style.cursor = 'default';
        slots.armor.onclick = null;
    }
    
    const acc = eq.accessories || {};
    ['ring1', 'ring2', 'necklace', 'bracelet1', 'bracelet2', 'earring1', 'earring2'].forEach(slotKey => {
        const item = acc[slotKey];
        const slotEl = slots[slotKey];
        if (item) {
            slotEl.textContent = item.icon;
            slotEl.title = item.name;
            slotEl.style.cursor = 'pointer';
            slotEl.onclick = () => openEquipmentInspect(slotKey);
        } else {
            slotEl.textContent = '-';
            slotEl.title = '';
            slotEl.style.cursor = 'default';
            slotEl.onclick = null;
        }
    });
}

function renderCharacterQuestsModal() {
    const container = document.getElementById('characterQuestsContentModal');
    if (!container) return;
    
    const activeQuests = gameState.quests?.active || [];
    if (activeQuests.length === 0) {
        container.innerHTML = `<div class="quest-desc">Нет активных заданий.</div>`;
        return;
    }
    
    container.innerHTML = '';
    
    if (!gameState.selectedQuestId) {
        gameState.selectedQuestId = activeQuests[0]?.id || null;
    }
    
    activeQuests.forEach(q => {
        const item = document.createElement('div');
        item.className = 'quest-item';
        const progressText = q.type === 'kill' && q.required
            ? `${q.current}/${q.required}`
            : q.type === 'fish' && q.required
            ? `${q.current}/${q.required}`
            : '';
        const rewards = q.rewards || {};
        const rewardText = (rewards.gold || rewards.xp)
            ? `${rewards.gold ? `💰 ${formatCurrency(rewards.gold)}` : ''} ${rewards.xp ? `XP ${rewards.xp}` : ''}`.trim()
            : '';
        const isSelected = gameState.selectedQuestId === q.id;
        const detailedDesc = q.detailedDescription || q.description;
        const instructions = q.instructions ? `<div class="quest-instructions" style="font-size: 0.85em; color: var(--sao-text-dim); margin-top: 4px;">📋 ${q.instructions}</div>` : '';
        const canComplete = q.current >= q.required && q.required > 0;
        
        item.innerHTML = `
            <div class="quest-item-header">
                <div class="quest-title">${q.title}</div>
                <div class="quest-status quest-status-active">Активно</div>
            </div>
            <div class="quest-desc">${detailedDesc}</div>
            ${instructions}
            <div class="quest-progress">
                ${progressText ? `Прогресс: ${progressText}` : ''}
            </div>
            ${rewardText ? `<div class="quest-rewards">Награды: ${rewardText}</div>` : ''}
            <div style="margin-top: 8px; display: flex; gap: 6px;">
                <button class="sao-btn sao-btn-action" onclick="selectQuestForMain('${q.id}')" style="flex: 1; font-size: 0.85em; padding: 6px;">
                    ${isSelected ? '✓ Выбрано' : 'Выбрать для главной'}
                </button>
                ${canComplete ? `<button class="sao-btn sao-btn-primary" onclick="turnInQuest('${q.id}')" style="flex: 1; font-size: 0.85em; padding: 6px;">✅ Сдать</button>` : ''}
            </div>
        `;
        if (isSelected) {
            item.style.border = '2px solid var(--sao-green)';
            item.style.boxShadow = '0 0 10px rgba(0, 255, 136, 0.3)';
        }
        container.appendChild(item);
    });
}

function closeCharacterTabsModal() {
    const modal = document.getElementById('characterTabsModal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

function addQuest(quest) {
    if (!gameState.quests.active) gameState.quests.active = [];
    
    // Для циклических заданий проверяем только активные
    const isCyclical = quest.cyclical || false;
    if (isCyclical) {
        const existingActive = gameState.quests.active.find(q => q.baseId === quest.baseId || q.id === quest.id);
        if (existingActive) {
            addLog(`📜 Задание "${quest.title}" уже активно.`);
            return;
        }
    } else {
        const exists = gameState.quests.active.some(q => q.id === quest.id) ||
            gameState.quests.completed?.some(q => q.id === quest.id) ||
            gameState.quests.failed?.some(q => q.id === quest.id);
        if (exists) return;
    }

    const q = {
        id: quest.id,
        baseId: quest.baseId || quest.id, // Для циклических заданий
        title: quest.title,
        description: quest.description,
        detailedDescription: quest.detailedDescription || quest.description, // Подробное описание с инструкциями
        instructions: quest.instructions || '', // Пошаговые инструкции
        type: quest.type || 'story',
        targetMobKey: quest.targetMobKey || null,
        required: quest.required || 0,
        current: quest.current || 0,
        source: quest.source || 'Неизвестно',
        rewards: quest.rewards || { gold: 0, xp: 0 },
        status: 'active',
        fishRarityMin: quest.fishRarityMin || null,
        cyclical: isCyclical,
        cycleCount: quest.cycleCount || 0, // Количество прохождений цикла
        resourceRewards: quest.resourceRewards || null // Ценные ресурсы
    };
    gameState.quests.active.push(q);
    addLog(`📜 Новое задание: "${q.title}"`);
    saveGame();
}

function completeQuest(id) {
    moveQuest(id, 'completed');
}

function failQuest(id) {
    moveQuest(id, 'failed');
}

function moveQuest(id, targetStatus) {
    if (!gameState.quests.active) gameState.quests.active = [];
    const idx = gameState.quests.active.findIndex(q => q.id === id);
    if (idx === -1) return;
    const q = gameState.quests.active.splice(idx, 1)[0];
    q.status = targetStatus;
    if (targetStatus === 'completed') {
        // Проверяем story-квесты, которые требуют завершения других квестов
        if (q.type === 'kill') {
            checkStoryQuestsAfterKillQuest(q);
        }
        // Награды
        const rw = q.rewards || {};
        const guildBuffs = getGuildBuffs();
        const goldRw = rw.gold ? Math.floor(rw.gold * guildBuffs.goldMul) : 0;
        const xpRw = rw.xp ? Math.floor(rw.xp * guildBuffs.expMul) : 0;
        if (goldRw) gameState.player.gold += goldRw;
        if (xpRw) gameState.player.xp += xpRw;
        
        // Ресурсы
        let resourceText = '';
        if (q.resourceRewards) {
            Object.keys(q.resourceRewards).forEach(resourceType => {
                const amount = q.resourceRewards[resourceType];
                // Добавляем ресурсы в инвентарь
                const resourceItem = normalizeItem({
                    id: Date.now() + Math.random(),
                    name: resourceType,
                    icon: '💎',
                    type: 'material',
                    rarity: 'rare',
                    value: amount * 10
                });
                if (addItemToInventory(resourceItem)) {
                    resourceText += `, ${amount}x ${resourceType}`;
                }
            });
        }
        
        addLog(`✅ Задание выполнено: "${q.title}" (+${formatCurrency(goldRw || 0)}, +${xpRw || 0} XP${resourceText})`);
        checkLevelUp();
        
        // Если задание циклическое, создаем новую версию с увеличенными наградами и сложностью
        if (q.cyclical) {
            const cycleCount = (q.cycleCount || 0) + 1;
            const multiplier = 1 + (cycleCount * 0.3); // Увеличиваем на 30% за каждый цикл
            
            const newQuest = {
                id: `${q.baseId}_cycle_${cycleCount}`,
                baseId: q.baseId,
                title: `${q.title} (Цикл ${cycleCount + 1})`,
                description: q.description,
                detailedDescription: q.detailedDescription,
                instructions: q.instructions,
                type: q.type,
                targetMobKey: q.targetMobKey,
                required: Math.ceil((q.required || 1) * multiplier), // Увеличиваем количество
                current: 0,
                source: q.source,
                rewards: {
                    gold: Math.floor((rw.gold || 0) * multiplier),
                    xp: Math.floor((rw.xp || 0) * multiplier)
                },
                cyclical: true,
                cycleCount: cycleCount,
                resourceRewards: q.resourceRewards ? Object.keys(q.resourceRewards).reduce((acc, key) => {
                    acc[key] = Math.ceil(q.resourceRewards[key] * multiplier);
                    return acc;
                }, {}) : null
            };
            addQuest(newQuest);
        } else {
            gameState.quests.completed = gameState.quests.completed || [];
            gameState.quests.completed.push(q);
        }
    } else if (targetStatus === 'failed') {
        gameState.quests.failed = gameState.quests.failed || [];
        gameState.quests.failed.push(q);
        addLog(`❌ Задание провалено: "${q.title}"`);
    }
    saveGame();
    renderQuests(targetStatus === 'completed' ? 'active' : targetStatus === 'failed' ? 'failed' : 'active');
    if (document.getElementById('characterTabQuests')?.classList.contains('active')) {
        renderCharacterQuests();
    }
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        const activePane = document.querySelector('.character-tab-modal-pane.active');
        if (activePane && activePane.id === 'characterTabModalQuests') {
            renderCharacterQuestsModal();
        }
    }
    updateUI();
}

// Проверка story-квестов после завершения kill-задания
function checkStoryQuestsAfterKillQuest(completedKillQuest) {
    if (!gameState.quests?.active?.length) return;
    
    gameState.quests.active.forEach(storyQuest => {
        // Проверяем story-квесты, которые требуют завершения охотничьего задания
        if (storyQuest.type === 'story' && storyQuest.id === 'intro_join_guild') {
            // Задание "Доверие гильдмастера" завершается после любого kill-задания
            completeQuest(storyQuest.id);
            addLog(`📜 Story-задание "${storyQuest.title}" автоматически завершено!`);
        }
    });
}

function renderQuests(tab) {
    const list = document.getElementById('questsList');
    if (!list) return;
    list.innerHTML = '';

    const data = (gameState.quests && gameState.quests[tab]) || [];
    if (data.length === 0) {
        list.innerHTML = `<div class="quest-item"><div class="quest-desc">Нет заданий в этой категории.</div></div>`;
        return;
    }

    data.forEach(q => {
        const item = document.createElement('div');
        item.className = 'quest-item';
        const statusClass = q.status === 'completed'
            ? 'quest-status-completed'
            : q.status === 'failed'
            ? 'quest-status-failed'
            : 'quest-status-active';
        const statusLabel = q.status === 'completed'
            ? 'Выполнено'
            : q.status === 'failed'
            ? 'Провалено'
            : 'Активно';
        const progressText = q.type === 'kill' && q.required
            ? `${q.current}/${q.required}`
            : q.type === 'fish' && q.required
            ? `${q.current}/${q.required}`
            : '';
        const rewards = q.rewards || {};
        const rewardText = (rewards.gold || rewards.xp)
            ? `${rewards.gold ? `💰 ${formatCurrency(rewards.gold)}` : ''} ${rewards.xp ? `XP ${rewards.xp}` : ''}`.trim()
            : '';
        
        const detailedDesc = q.detailedDescription || q.description;
        const instructions = q.instructions ? `<div class="quest-instructions">📋 Инструкции: ${q.instructions}</div>` : '';
        const resourceRewards = q.resourceRewards ? Object.keys(q.resourceRewards).map(key => 
            `${q.resourceRewards[key]}x ${key}`
        ).join(', ') : '';
        const resourceText = resourceRewards ? `<div class="quest-resources">💎 Ресурсы: ${resourceRewards}</div>` : '';
        const canComplete = q.status === 'active' && q.current >= q.required && q.required > 0;
        const completeBtn = canComplete ? `<button class="sao-btn sao-btn-action quest-complete-btn" onclick="turnInQuest('${q.id}')" style="margin-top: 8px; width: 100%;">✅ Сдать задание</button>` : '';

        item.innerHTML = `
            <div class="quest-item-header">
                <div class="quest-title">${q.title}</div>
                <div class="quest-status ${statusClass}">${statusLabel}</div>
            </div>
            <div class="quest-desc">${detailedDesc}</div>
            ${instructions}
            <div class="quest-progress">
                ${progressText ? `Прогресс: ${progressText}` : ''}
                ${q.source ? `<span style="float:right; opacity:.8;">Источник: ${q.source}</span>` : ''}
            </div>
            ${rewardText ? `<div class="quest-rewards">Награды: ${rewardText}</div>` : ''}
            ${resourceText}
            ${completeBtn}
        `;
        list.appendChild(item);
    });
}

// Рендер заданий в панели персонажа
function renderCharacterQuests() {
    const container = document.getElementById('characterQuestsContent');
    if (container) {
        const activeQuests = gameState.quests?.active || [];
        if (activeQuests.length === 0) {
            container.innerHTML = `<div class="quest-desc">Нет активных заданий.</div>`;
        } else {
            container.innerHTML = '';
            
            // Выбранное задание для главной страницы
            if (!gameState.selectedQuestId) {
                gameState.selectedQuestId = activeQuests[0]?.id || null;
            }
            
            activeQuests.forEach(q => {
                const item = document.createElement('div');
                item.className = 'quest-item';
                const progressText = q.type === 'kill' && q.required
                    ? `${q.current}/${q.required}`
                    : q.type === 'fish' && q.required
                    ? `${q.current}/${q.required}`
                    : '';
                const rewards = q.rewards || {};
                const rewardText = (rewards.gold || rewards.xp)
                    ? `${rewards.gold ? `💰 ${formatCurrency(rewards.gold)}` : ''} ${rewards.xp ? `XP ${rewards.xp}` : ''}`.trim()
                    : '';
                const isSelected = gameState.selectedQuestId === q.id;
                const detailedDesc = q.detailedDescription || q.description;
                const instructions = q.instructions ? `<div class="quest-instructions" style="font-size: 0.85em; color: var(--sao-text-dim); margin-top: 4px;">📋 ${q.instructions}</div>` : '';
                const canComplete = q.current >= q.required && q.required > 0;
                
                item.innerHTML = `
                    <div class="quest-item-header">
                        <div class="quest-title">${q.title}</div>
                        <div class="quest-status quest-status-active">Активно</div>
                    </div>
                    <div class="quest-desc">${detailedDesc}</div>
                    ${instructions}
                    <div class="quest-progress">
                        ${progressText ? `Прогресс: ${progressText}` : ''}
                    </div>
                    ${rewardText ? `<div class="quest-rewards">Награды: ${rewardText}</div>` : ''}
                    <div style="margin-top: 8px; display: flex; gap: 6px;">
                        <button class="sao-btn sao-btn-action" onclick="selectQuestForMain('${q.id}')" style="flex: 1; font-size: 0.85em; padding: 6px;">
                            ${isSelected ? '✓ Выбрано' : 'Выбрать для главной'}
                        </button>
                        ${canComplete ? `<button class="sao-btn sao-btn-primary" onclick="turnInQuest('${q.id}')" style="flex: 1; font-size: 0.85em; padding: 6px;">✅ Сдать</button>` : ''}
                    </div>
                `;
                if (isSelected) {
                    item.style.border = '2px solid var(--sao-green)';
                    item.style.boxShadow = '0 0 10px rgba(0, 255, 136, 0.3)';
                }
                container.appendChild(item);
            });
        }
    }
    
    // Обновляем модальное окно, если оно открыто
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        const activePane = document.querySelector('.character-tab-modal-pane.active');
        if (activePane && activePane.id === 'characterTabModalQuests') {
            renderCharacterQuestsModal();
        }
    }
}

// Выбрать задание для отображения на главной странице
function selectQuestForMain(questId) {
    gameState.selectedQuestId = questId;
    saveGame();
    renderCharacterQuests();
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        renderCharacterQuestsModal();
    }
    updateMainPageQuest();
}

// Сдать задание
function turnInQuest(questId) {
    const quest = gameState.quests?.active?.find(q => q.id === questId);
    if (!quest) return;
    if (quest.current < quest.required) {
        addLog(`❌ Задание "${quest.title}" ещё не выполнено! Прогресс: ${quest.current}/${quest.required}`);
        return;
    }
    moveQuest(questId, 'completed');
}

// Обновить отображение задания на главной странице
function updateMainPageQuest() {
    // Можно добавить отображение выбранного задания на главной странице
    // Пока просто обновляем если нужно
}

// Открыть локацию
function openLocation(locationKey) {
    const location = cityLocations[locationKey];
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    
    if (location.type === 'weaponShop') {
        currentWeaponShopMode = 'buy';
        renderWeaponShop(content);
    } else if (location.type === 'armorerShop') {
        currentArmorerShopMode = 'buy';
        renderArmorerShop(content);
    } else if (location.type === 'magicShop') {
        currentMagicShopMode = 'buy';
        renderMagicShop(content);
    } else if (location.type === 'jewelerShop') {
        currentJewelerShopMode = 'buy';
        renderJewelerShop(content);
    } else if (location.type === 'grocerShop') {
        currentGrocerShopMode = 'sell';
        renderGrocerShop(content);
    } else if (location.type === 'shop') {
        renderShop(locationKey, content);
    } else if (location.type === 'bank') {
        renderBank(content);
    } else if (location.type === 'port') {
        renderPort(content);
    } else if (location.type === 'residential') {
        renderResidential(content);
    } else if (location.type === 'guild') {
        renderGuild(content);
    } else if (location.type === 'blacksmith') {
        renderBlacksmith(content);
    } else if (location.type === 'dungeon') {
        enterDungeon();
        return;
    } else if (location.type === 'administration') {
        renderAdministration(content);
    } else if (location.type === 'restArea') {
        renderRestArea(content);
    }
    
    modal.classList.remove('hidden');
}

// Зона отдыха
function renderRestArea(container) {
    if (gameState.currentLocation !== 'city') {
        container.innerHTML = `
            <h2>🛏️ Зона отдыха</h2>
            <p style="color: var(--sao-text-dim);">Вы можете отдыхать только в городе.</p>
        `;
        return;
    }
    
    const effMax = getEffectiveMaxHP();
    const currentHP = gameState.player.hp;
    const hpToRestore = effMax - currentHP;
    const isResting = gameState.restState.isResting;
    
    // Вычисляем время восстановления (максимум 60 секунд)
    // Формула: время = (HP_нужно_восстановить / Максимальное_HP) * 60 секунд
    // Минимум 3 секунды для небольшого восстановления
    const restDuration = hpToRestore > 0 
        ? Math.max(3, Math.min(60, Math.ceil((hpToRestore / effMax) * 60)))
        : 0;
    
    let contentHtml = `
        <h2>🛏️ Зона отдыха</h2>
        <div class="rest-area-info">
            <p>В зоне отдыха вы можете восстановить здоровье. Время восстановления зависит от количества потерянного HP.</p>
            <div class="rest-stats">
                <div class="rest-stat-row">
                    <span>Текущее HP:</span>
                    <span>${currentHP}/${effMax}</span>
                </div>
                <div class="rest-stat-row">
                    <span>Нужно восстановить:</span>
                    <span>${hpToRestore} HP</span>
                </div>
                <div class="rest-stat-row">
                    <span>Время восстановления:</span>
                    <span>${restDuration} сек</span>
                </div>
            </div>
    `;
    
    if (isResting) {
        const elapsed = Math.floor((Date.now() - gameState.restState.restStartTime) / 1000);
        const remaining = Math.max(0, gameState.restState.restDuration - elapsed);
        const progress = Math.min(100, (elapsed / gameState.restState.restDuration) * 100);
        const restoredHP = Math.floor((gameState.restState.hpToRestore * progress) / 100);
        const currentRestoredHP = gameState.restState.startHP + restoredHP;
        
        contentHtml += `
            <div class="rest-progress-section">
                <h3>Восстановление...</h3>
                <div class="rest-progress-bar-container">
                    <div class="rest-progress-bar" style="width: ${progress}%"></div>
                    <div class="rest-progress-text">${Math.floor(progress)}%</div>
                </div>
                <div class="rest-progress-info">
                    <div>Осталось времени: <strong>${remaining} сек</strong></div>
                    <div>Восстановлено: <strong>${restoredHP}/${gameState.restState.hpToRestore} HP</strong></div>
                    <div>Текущее HP: <strong>${currentRestoredHP}/${effMax}</strong></div>
                </div>
                <button class="sao-btn sao-btn-secondary" onclick="stopResting()" style="margin-top: 15px; width: 100%;">Прервать отдых</button>
            </div>
        `;
    } else {
        if (hpToRestore <= 0) {
            contentHtml += `
                <div class="rest-status">
                    <p style="color: var(--sao-green); font-weight: bold;">✅ У вас полное здоровье!</p>
                </div>
            `;
        } else {
            contentHtml += `
                <button class="sao-btn sao-btn-primary" onclick="startResting()" style="margin-top: 15px; width: 100%; padding: 15px; font-size: 1.1em;">
                    🛏️ Начать отдых (${restDuration} сек)
                </button>
            `;
        }
    }
    
    contentHtml += `</div>`;
    container.innerHTML = contentHtml;
}

function startResting() {
    if (gameState.currentLocation !== 'city') {
        addLog('❌ Вы можете отдыхать только в городе.');
        return;
    }
    
    const effMax = getEffectiveMaxHP();
    const currentHP = gameState.player.hp;
    const hpToRestore = effMax - currentHP;
    
    if (hpToRestore <= 0) {
        addLog('✅ У вас уже полное здоровье!');
        return;
    }
    
    const restDuration = Math.max(3, Math.min(60, Math.ceil((hpToRestore / effMax) * 60)));
    
    gameState.restState = {
        isResting: true,
        restStartTime: Date.now(),
        restDuration: restDuration,
        hpToRestore: hpToRestore,
        startHP: currentHP,
        restInterval: null
    };
    
    addLog(`🛏️ Начато восстановление HP. Время: ${restDuration} сек`);
    
    // Запускаем интервал обновления
    gameState.restState.restInterval = setInterval(() => {
        updateResting();
    }, 100); // Обновляем каждые 100мс для плавности
    
    // Обновляем UI
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    if (modal && content && !modal.classList.contains('hidden')) {
        renderRestArea(content);
    }
    updateUI();
    saveGame();
}

function updateResting() {
    if (!gameState.restState.isResting) {
        if (gameState.restState.restInterval) {
            clearInterval(gameState.restState.restInterval);
            gameState.restState.restInterval = null;
        }
        return;
    }
    
    // Проверяем, что игрок все еще в городе
    if (gameState.currentLocation !== 'city') {
        stopResting();
        addLog('❌ Отдых прерван: вы покинули город.');
        return;
    }
    
    const elapsed = (Date.now() - gameState.restState.restStartTime) / 1000;
    const progress = Math.min(1, elapsed / gameState.restState.restDuration);
    
    const effMax = getEffectiveMaxHP();
    const restoredHP = Math.floor(gameState.restState.hpToRestore * progress);
    const newHP = Math.min(effMax, gameState.restState.startHP + restoredHP);
    
    gameState.player.hp = newHP;
    
    // Обновляем UI каждую секунду
    if (Math.floor(elapsed) !== Math.floor((elapsed - 0.1))) {
        updateUI();
        
        const modal = document.getElementById('locationModal');
        const content = document.getElementById('modalContent');
        if (modal && content && !modal.classList.contains('hidden')) {
            renderRestArea(content);
        }
    }
    
    // Завершаем восстановление
    if (progress >= 1) {
        gameState.player.hp = effMax;
        gameState.restState.isResting = false;
        if (gameState.restState.restInterval) {
            clearInterval(gameState.restState.restInterval);
            gameState.restState.restInterval = null;
        }
        addLog(`✅ Здоровье полностью восстановлено!`);
        updateUI();
        saveGame();
        
        const modal = document.getElementById('locationModal');
        const content = document.getElementById('modalContent');
        if (modal && content && !modal.classList.contains('hidden')) {
            renderRestArea(content);
        }
    }
}

function stopResting() {
    if (!gameState.restState.isResting) return;
    
    const effMax = getEffectiveMaxHP();
    const elapsed = (Date.now() - gameState.restState.restStartTime) / 1000;
    const progress = Math.min(1, elapsed / gameState.restState.restDuration);
    const restoredHP = Math.floor(gameState.restState.hpToRestore * progress);
    const newHP = Math.min(effMax, gameState.restState.startHP + restoredHP);
    
    gameState.player.hp = newHP;
    gameState.restState.isResting = false;
    
    if (gameState.restState.restInterval) {
        clearInterval(gameState.restState.restInterval);
        gameState.restState.restInterval = null;
    }
    
    addLog(`⏸️ Отдых прерван. Восстановлено ${restoredHP} HP.`);
    updateUI();
    saveGame();
    
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    if (modal && content && !modal.classList.contains('hidden')) {
        renderRestArea(content);
    }
}

function cityNpcSectionHtml(locationKey) {
    const npcs = cityNpcs[locationKey] || [];
    if (!npcs.length) return '';
    return `
        <div class="modal-section">
            <h3>НПС</h3>
            ${npcs.map(npc => `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${npc.name}</div>
                        <div class="shop-item-price" style="opacity:.85;">${npc.role}</div>
                        <div class="shop-item-description">${npc.description}</div>
                    </div>
                    ${npc.questTemplateId ? `
                        <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">
                            ${!hasQuest(npc.questTemplateId) ? `
                                <button class="sao-btn sao-btn-primary" onclick="acceptNpcQuest('${npc.questTemplateId}')" style="flex: 1;">
                                    ✅ Взять задание
                                </button>
                                <button class="sao-btn sao-btn-secondary" onclick="declineNpcQuest('${npc.questTemplateId}')" style="flex: 1;">
                                    ❌ Отказаться
                                </button>
                            ` : `
                                <button class="sao-btn sao-btn-secondary" disabled style="flex: 1;">
                                    ✓ Задание взято
                                </button>
                                ${canTurnInQuestAtNpc(npc.questTemplateId) ? `
                                    <button class="sao-btn sao-btn-action" onclick="turnInQuestAtNpc('${npc.questTemplateId}')" style="flex: 1;">
                                        ✅ Сдать задание
                                    </button>
                                ` : ''}
                            `}
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

function getDungeonNpcById(id) {
    return dungeonUniqueNpcs.find(n => n.id === id);
}

function maybeTriggerDungeonNpc(floor) {
    if (!floor) return;
    const baseChance = 0.02;
    const bonus = gameState.player.class === 'bezklass' ? 0.03 : 0; // Безклассовый чаще встречает редких НПС
    const chance = baseChance + bonus;
    if (Math.random() >= chance) return;

    const candidates = dungeonUniqueNpcs.filter(npc =>
        !npc.floors || npc.floors.includes(floor.id)
    );
    if (!candidates.length) return;
    const npc = candidates[Math.floor(Math.random() * candidates.length)];
    openDungeonNpcEncounter(npc);
}

function openDungeonNpcEncounter(npc) {
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    if (!modal || !content) return;

    const isBez = gameState.player.class === 'bezklass';

    content.innerHTML = `
        <h2>${npc.icon} ${npc.name}</h2>
        <div class="modal-section">
            <h3>${npc.role}</h3>
            <p>${npc.description}</p>
        </div>
        <div class="modal-section">
            <h3>Действия</h3>
            ${npc.type === 'merchant' ? `
                <button class="sao-btn sao-btn-action" onclick="openDungeonNpcShop('${npc.id}')">Открыть товары</button>
            ` : ''}
            ${npc.normalQuestTemplateId ? `
                <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">
                    ${!hasQuest(npc.normalQuestTemplateId) ? `
                        <button class="sao-btn sao-btn-primary" onclick="acceptNpcQuest('${npc.normalQuestTemplateId}')" style="flex: 1;">
                            ✅ Взять задание
                        </button>
                        <button class="sao-btn sao-btn-secondary" onclick="declineNpcQuest('${npc.normalQuestTemplateId}')" style="flex: 1;">
                            ❌ Отказаться
                        </button>
                    ` : `
                        <button class="sao-btn sao-btn-secondary" disabled style="flex: 1;">
                            ✓ Задание взято
                        </button>
                        ${canTurnInQuestAtNpc(npc.normalQuestTemplateId) ? `
                            <button class="sao-btn sao-btn-action" onclick="turnInQuestAtNpc('${npc.normalQuestTemplateId}')" style="flex: 1;">
                                ✅ Сдать задание
                            </button>
                        ` : ''}
                    `}
                </div>
            ` : ''}
            ${isBez && npc.hiddenQuestTemplateId ? `
                <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">
                    ${!hasQuest(npc.hiddenQuestTemplateId) ? `
                        <button class="sao-btn sao-btn-primary" onclick="acceptNpcQuest('${npc.hiddenQuestTemplateId}')" style="flex: 1;">
                            ✅ Взять скрытое задание
                        </button>
                        <button class="sao-btn sao-btn-secondary" onclick="declineNpcQuest('${npc.hiddenQuestTemplateId}')" style="flex: 1;">
                            ❌ Отказаться
                        </button>
                    ` : `
                        <button class="sao-btn sao-btn-secondary" disabled style="flex: 1;">
                            ✓ Скрытое задание взято
                        </button>
                        ${canTurnInQuestAtNpc(npc.hiddenQuestTemplateId) ? `
                            <button class="sao-btn sao-btn-action" onclick="turnInQuestAtNpc('${npc.hiddenQuestTemplateId}')" style="flex: 1;">
                                ✅ Сдать задание
                            </button>
                        ` : ''}
                    `}
                </div>
            ` : ''}
            ${isBez && npc.type === 'merchant' ? `
                <div style="margin-top:8px; font-size:0.85em; color:rgba(255,255,255,0.75);">
                    Благодаря Проклятию удачи вы чувствуете, что Кайн показывает то, чего другие не увидят.
                </div>
            ` : ''}
        </div>
    `;

    modal.classList.remove('hidden');
}

function openDungeonNpcShop(npcId) {
    const npc = getDungeonNpcById(npcId);
    if (!npc) return;
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    const isBez = gameState.player.class === 'bezklass';

    const items = [
        ...(npc.itemsNormal || []),
        ...(isBez ? (npc.itemsHidden || []) : [])
    ];

    content.innerHTML = `
        <h2>${npc.icon} Магазин: ${npc.name}</h2>
        <div class="modal-section">
            <h3>Товары</h3>
            ${items.map((item, idx) => `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon || '📦'} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        ${item.attack ? `<div>+${item.attack} к атаке</div>` : ''}
                        ${item.defense ? `<div>+${item.defense} к защите</div>` : ''}
                        ${item.hpRestore ? `<div>Восстанавливает ${item.hpRestore} HP</div>` : ''}
                        ${isBez && (npc.itemsHidden || []).includes(item) ? `<div class="shop-item-description">[Скрытый товар]</div>` : ''}
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyDungeonNpcItem('${npc.id}', ${idx})"
                        ${gameState.player.gold < item.price ? 'disabled' : ''}>
                        Купить
                    </button>
                </div>
            `).join('')}
        </div>
    `;

    modal.classList.remove('hidden');
}

function buyDungeonNpcItem(npcId, index) {
    const npc = getDungeonNpcById(npcId);
    if (!npc) return;
    const isBez = gameState.player.class === 'bezklass';
    const items = [
        ...(npc.itemsNormal || []),
        ...(isBez ? (npc.itemsHidden || []) : [])
    ];
    const item = items[index];
    if (!item) return;
    if (gameState.player.gold < item.price) return;

    gameState.player.gold -= item.price;

    const bought = normalizeItem({
        id: Date.now() + Math.random(),
        name: item.name,
        icon: item.icon || '📦',
        type: item.type || 'material',
        rarity: item.rarity || 'rare',
        attack: item.attack || 0,
        defense: item.defense || 0,
        value: item.price
    });

    if (['weapon', 'armor', 'accessory'].includes(bought.type) && isHighRarity(bought.rarity) && !bought.hidden) {
        const req = getBlacksmithRequiredLevelForRarity(bought.rarity);
        const tpl = getHiddenPropertyTemplateForItem(`dungeonNpc_${npc.id}_${bought.name}`);
        bought.hidden = {
            discovered: isBez, // Безклассовый может сразу видеть полное описание
            requiredBlacksmithLevel: req,
            short: tpl.short,
            full: tpl.full
        };
    }

    if (addItemToInventory(bought)) {
        addLog(`🧙‍♂️ Куплено у ${npc.name}: ${bought.name}`);
    } else {
        addLog(`❌ Инвентарь полон!`);
        gameState.player.gold += item.price; // Возвращаем деньги
    }
    renderInventory();
    updateUI();
    saveGame();
}

function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
}

function isHighRarity(rarity) {
    return ['unique', 'legendary', 'mythic', 'divine'].includes(rarity);
}

function getBlacksmithRequiredLevelForRarity(rarity) {
    if (rarity === 'unique') return 3;
    if (rarity === 'legendary') return 5;
    if (rarity === 'mythic') return 8;
    if (rarity === 'divine') return 12;
    return 999;
}

function getLuckBonusFactor() {
    // Удача — обычная характеристика для всех классов, кроме Безклассового.
    // Безклассовый: "Проклятие удачи" даёт дебаф (меньше лута).
    if (gameState.player.class === 'bezklass') return 0.85;
    const luck = gameState.player.luck || 0;
    return 1 + luck * 0.02; // +2% к шансу дропа за 1 удачу
}

function maybeUpgradeRarity(baseRarity) {
    // Апгрейд редкости отключён (можно вернуть позже отдельной механикой).
    return baseRarity;
}

function getGuildBuffs() {
    const g = gameState.guild || {};
    const b = g.buildings || {};
    let attack = 0, defense = 0, exp = 0, gold = 0, crit = 0, maxHPBonus = 0;

    Object.keys(guildBuildingsConfig).forEach(key => {
        const conf = guildBuildingsConfig[key];
        const lvl = b[key]?.level || 0;
        if (!lvl) return;
        const buffs = conf.buffs || {};
        if (buffs.attack) attack += buffs.attack * lvl;
        if (buffs.defense) defense += buffs.defense * lvl;
        if (buffs.exp) exp += buffs.exp * lvl;
        if (buffs.gold) gold += buffs.gold * lvl;
        if (buffs.crit) crit += buffs.crit * lvl;
    });

    const plot = gameState.player.landPlot || {};
    if (plot.purchased && Array.isArray(plot.buildings)) {
        const cl = gameState.player.class || '';
        plot.buildings.forEach(bk => {
            const cfg = FARM_BUILDINGS[bk];
            if (!cfg || !cfg.buff) return;
            if (cfg.classRestriction && cfg.classRestriction !== cl) return;
            const buf = cfg.buff;
            if (buf.attack) attack += buf.attack;
            if (buf.defense) defense += buf.defense;
            if (buf.gold) gold += buf.gold;
            if (buf.crit) crit += buf.crit;
            if (typeof buf.maxHP === 'number') maxHPBonus += buf.maxHP;
        });
    }

    return {
        attackMul: 1 + attack,
        defenseMul: 1 + defense,
        expMul: 1 + exp,
        goldMul: 1 + gold,
        critBonus: crit,
        maxHPBonus
    };
}

function getEffectiveMaxHP() {
    const base = gameState.player?.maxHP ?? 100;
    return base + (getGuildBuffs().maxHPBonus || 0);
}

function getHiddenPropertyTemplateForItem(itemKey) {
    const pool = [
        { short: 'Слабый резонанс. Кажется, предмет «помогает в бою».', full: 'Резонанс: +5% к урону по элитным противникам.' },
        { short: 'Поглощение. Что-то связано с восстановлением.', full: 'Поглощение: 3% нанесённого урона возвращается как HP.' },
        { short: 'Тяготение. Снижает сопротивление врага.', full: 'Тяготение: -2 к защите врага на 2 хода (шанс 20% при ударе).' },
        { short: 'Холод. Как будто замедляет.', full: 'Холод: 15% шанс замедлить врага (уменьшает его урон на 10% на 2 хода).' },
        { short: 'Пламя. Оставляет ожог.', full: 'Пламя: 20% шанс наложить ожог (доп. урон 5% от maxHP врага за ход, 2 хода).' }
    ];
    let hash = 0;
    for (let i = 0; i < itemKey.length; i++) hash = (hash * 31 + itemKey.charCodeAt(i)) % 100000;
    return pool[hash % pool.length];
}

function canSeeHiddenFullText() {
    return gameState.player.class === 'bezklass';
}

function getVisibleHiddenText(item) {
    if (!item?.hidden) return '';
    if (!item.hidden.discovered) {
        if (gameState.player.class === 'bezklass') return 'Скрытое свойство: ?????';
        return '';
    }
    return canSeeHiddenFullText() ? item.hidden.full : item.hidden.short;
}

function getPlayerTotalAttack() {
    const eq = gameState.player.equipment || { weapon: null, armor: null, accessories: null };
    const guildBuffs = getGuildBuffs();
    let v = gameState.player.attack;
    if (eq.weapon) v += eq.weapon.attack || 0;
    const acc = eq.accessories || {};
    Object.values(acc).forEach(it => { if (it) v += it.attack || 0; });
    v = Math.floor(v * guildBuffs.attackMul);
    if (gameState.player.class === 'bezklass') v = Math.floor(v * 0.75);
    return v;
}

function getPlayerTotalDefenseOnly() {
    const eq = gameState.player.equipment || { weapon: null, armor: null, accessories: null };
    const guildBuffs = getGuildBuffs();
    let v = gameState.player.defense;
    if (eq.armor) v += eq.armor.defense || 0;
    const acc = eq.accessories || {};
    Object.values(acc).forEach(it => { if (it) v += it.defense || 0; });
    v = Math.floor(v * guildBuffs.defenseMul);
    if (gameState.player.class === 'bezklass') v = Math.floor(v * 0.75);
    return v;
}

function meetsItemRequirements(item) {
    const lv = gameState.player.level || 0;
    const atk = getPlayerTotalAttack();
    const def = getPlayerTotalDefenseOnly();
    if (lv < (item.levelReq || 0)) return false;
    if ((item.attackReq || 0) > 0 && atk < item.attackReq) return false;
    if ((item.defenseReq || 0) > 0 && def < item.defenseReq) return false;
    return true;
}

let currentWeaponShopTab = WEAPON_TYPES[0]?.key || 'katana';
let currentArmorerShopTab = ARMOR_TYPES[0]?.key || 'light';
let currentWeaponShopMode = 'buy';
let currentArmorerShopMode = 'buy';
let currentMagicShopMode = 'buy';
let currentMagicShopTab = 'quarterstaff';
let currentJewelerShopMode = 'buy';
let currentGrocerShopMode = 'sell';

function sellItemToShop(shopKey, invIndex) {
    const item = gameState.player.inventory[invIndex];
    if (!item) return;
    const val = (item.value != null ? item.value : item.price) || 0;
    const gold = Math.max(1, Math.floor(val * 0.5));
    gameState.player.gold += gold;
    gameState.player.inventory.splice(invIndex, 1);
    addLog(`Продано: ${item.name} за ${formatCurrency(gold)}.`);
    updateUI();
    renderInventory();
    const content = document.getElementById('modalContent');
    if (content) {
        if (shopKey === 'weaponShop') renderWeaponShop(content);
        else if (shopKey === 'armorerShop') renderArmorerShop(content);
        else if (shopKey === 'magicShop') renderMagicShop(content);
        else if (shopKey === 'jewelerShop') renderJewelerShop(content);
        else if (shopKey === 'grocerShop') renderGrocerShop(content);
    }
    saveGame();
}

function renderWeaponShop(container) {
    const mainTabsHtml = `
        <div class="shop-main-tabs">
            <button type="button" class="shop-main-tab ${currentWeaponShopMode === 'buy' ? 'active' : ''}" onclick="currentWeaponShopMode='buy';renderWeaponShop(document.getElementById('modalContent'))">Купить</button>
            <button type="button" class="shop-main-tab ${currentWeaponShopMode === 'sell' ? 'active' : ''}" onclick="currentWeaponShopMode='sell';renderWeaponShop(document.getElementById('modalContent'))">Продать</button>
        </div>`;
    if (currentWeaponShopMode === 'sell') {
        const weapons = gameState.player.inventory.map((it, i) => it && it.type === 'weapon' ? { item: it, index: i } : null).filter(Boolean);
        container.innerHTML = `
            <h2>⚔️ ${cityLocations.weaponShop.name}</h2>
            ${mainTabsHtml}
            <div class="shop-items-grid">
                ${weapons.length ? weapons.map(({ item, index }) => {
                    const val = (item.value != null ? item.value : item.price) || 0;
                    const sellGold = Math.max(1, Math.floor(val * 0.5));
                    return `
                    <div class="shop-item-card">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${item.icon} ${item.name}</div>
                            <div class="shop-item-stat">+${item.attack || 0} к атаке</div>
                            <div class="shop-item-price">Продажа: 💰 ${formatCurrency(sellGold)}</div>
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="sellItemToShop('weaponShop', ${index})">Продать</button>
                    </div>`;
                }).join('') : '<p>Нет оружия для продажи.</p>'}
            </div>
            ${cityNpcSectionHtml('weaponShop')}
        `;
        return;
    }
    buildWeaponCatalog();
    const catalog = weaponCatalog[currentWeaponShopTab] || [];
    const tabHtml = WEAPON_TYPES.map(wt => `
        <button type="button" class="shop-subtab ${wt.key === currentWeaponShopTab ? 'active' : ''}" 
                data-tab="${wt.key}" onclick="setWeaponShopTab('${wt.key}')">${wt.icon} ${wt.name}</button>
    `).join('');
    const reqStr = (item) => {
        const p = [];
        if (item.levelReq > 0) p.push(`LV.${item.levelReq}`);
        if (item.attackReq > 0) p.push(`Атака ${item.attackReq}`);
        if (item.defenseReq > 0) p.push(`Защита ${item.defenseReq}`);
        return p.length ? p.join(', ') : '—';
    };
    container.innerHTML = `
        <h2>⚔️ ${cityLocations.weaponShop.name}</h2>
        ${mainTabsHtml}
        <div class="shop-subtabs">${tabHtml}</div>
        <div class="shop-items-grid">
            ${catalog.map((item, idx) => {
                const meets = meetsItemRequirements(item);
                const canBuy = meets && gameState.player.gold >= item.price;
                const req = reqStr(item);
                return `
                <div class="shop-item-card">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        <div class="shop-item-stat">+${item.attack} к атаке</div>
                        <div class="shop-item-req">Треб.: ${req}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyWeaponShopItem('${currentWeaponShopTab}', ${idx})" ${!canBuy ? 'disabled' : ''}>Купить</button>
                </div>
            `;
            }).join('')}
        </div>
        ${cityNpcSectionHtml('weaponShop')}
    `;
}

function setWeaponShopTab(tabKey) {
    if (typeof sfx !== 'undefined' && sfx.tabSwitch) sfx.tabSwitch();
    currentWeaponShopTab = tabKey;
    renderWeaponShop(document.getElementById('modalContent'));
}

function renderArmorerShop(container) {
    const mainTabsHtml = `
        <div class="shop-main-tabs">
            <button type="button" class="shop-main-tab ${currentArmorerShopMode === 'buy' ? 'active' : ''}" onclick="currentArmorerShopMode='buy';renderArmorerShop(document.getElementById('modalContent'))">Купить</button>
            <button type="button" class="shop-main-tab ${currentArmorerShopMode === 'sell' ? 'active' : ''}" onclick="currentArmorerShopMode='sell';renderArmorerShop(document.getElementById('modalContent'))">Продать</button>
        </div>`;
    if (currentArmorerShopMode === 'sell') {
        const armors = gameState.player.inventory.map((it, i) => it && it.type === 'armor' ? { item: it, index: i } : null).filter(Boolean);
        container.innerHTML = `
            <h2>🛡️ ${cityLocations.armorerShop.name}</h2>
            ${mainTabsHtml}
            <div class="shop-items-grid">
                ${armors.length ? armors.map(({ item, index }) => {
                    const val = (item.value != null ? item.value : item.price) || 0;
                    const sellGold = Math.max(1, Math.floor(val * 0.5));
                    return `
                    <div class="shop-item-card">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${item.icon} ${item.name}</div>
                            <div class="shop-item-stat">+${item.defense || 0} к защите</div>
                            <div class="shop-item-price">Продажа: 💰 ${formatCurrency(sellGold)}</div>
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="sellItemToShop('armorerShop', ${index})">Продать</button>
                    </div>`;
                }).join('') : '<p>Нет брони для продажи.</p>'}
            </div>
            ${cityNpcSectionHtml('armorerShop')}
        `;
        return;
    }
    buildArmorerCatalog();
    const catalog = armorerCatalog[currentArmorerShopTab] || [];
    const tabHtml = ARMOR_TYPES.map(at => `
        <button type="button" class="shop-subtab ${at.key === currentArmorerShopTab ? 'active' : ''}" 
                data-tab="${at.key}" onclick="setArmorerShopTab('${at.key}')">${at.icon} ${at.name}</button>
    `).join('');
    const reqStr = (item) => {
        const p = [];
        if (item.levelReq > 0) p.push(`LV.${item.levelReq}`);
        if (item.attackReq > 0) p.push(`Атака ${item.attackReq}`);
        if (item.defenseReq > 0) p.push(`Защита ${item.defenseReq}`);
        return p.length ? p.join(', ') : '—';
    };
    container.innerHTML = `
        <h2>🛡️ ${cityLocations.armorerShop.name}</h2>
        ${mainTabsHtml}
        <div class="shop-subtabs">${tabHtml}</div>
        <div class="shop-items-grid">
            ${catalog.map((item, idx) => {
                const meets = meetsItemRequirements(item);
                const canBuy = meets && gameState.player.gold >= item.price;
                const req = reqStr(item);
                return `
                <div class="shop-item-card">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        <div class="shop-item-stat">+${item.defense} к защите</div>
                        <div class="shop-item-req">Треб.: ${req}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyArmorerItem('${currentArmorerShopTab}', ${idx})" ${!canBuy ? 'disabled' : ''}>Купить</button>
                </div>
            `;
            }).join('')}
        </div>
        ${cityNpcSectionHtml('armorerShop')}
    `;
}

function setArmorerShopTab(tabKey) {
    if (typeof sfx !== 'undefined' && sfx.tabSwitch) sfx.tabSwitch();
    currentArmorerShopTab = tabKey;
    renderArmorerShop(document.getElementById('modalContent'));
}

function renderMagicShop(container) {
    buildMagicWeaponCatalog();
    const magicKeys = Object.keys(magicWeaponCatalog);
    const mainTabsHtml = `
        <div class="shop-main-tabs">
            <button type="button" class="shop-main-tab ${currentMagicShopMode === 'buy' ? 'active' : ''}" onclick="currentMagicShopMode='buy';renderMagicShop(document.getElementById('modalContent'))">Купить</button>
            <button type="button" class="shop-main-tab ${currentMagicShopMode === 'sell' ? 'active' : ''}" onclick="currentMagicShopMode='sell';renderMagicShop(document.getElementById('modalContent'))">Продать</button>
        </div>`;
    if (currentMagicShopMode === 'sell') {
        const weapons = gameState.player.inventory.map((it, i) => it && it.type === 'weapon' ? { item: it, index: i } : null).filter(Boolean);
        container.innerHTML = `
            <h2>🔮 ${cityLocations.magicShop.name}</h2>
            ${mainTabsHtml}
            <div class="shop-items-grid">
                ${weapons.length ? weapons.map(({ item, index }) => {
                    const val = (item.value != null ? item.value : item.price) || 0;
                    const sellGold = Math.max(1, Math.floor(val * 0.5));
                    return `
                    <div class="shop-item-card">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${item.icon} ${item.name}</div>
                            <div class="shop-item-stat">+${item.attack || 0} к атаке</div>
                            <div class="shop-item-price">Продажа: 💰 ${formatCurrency(sellGold)}</div>
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="sellItemToShop('magicShop', ${index})">Продать</button>
                    </div>`;
                }).join('') : '<p>Нет оружия для продажи.</p>'}
            </div>
            ${cityNpcSectionHtml('magicShop')}
        `;
        return;
    }
    const tabKey = magicKeys.includes(currentMagicShopTab) ? currentMagicShopTab : (magicKeys[0] || 'quarterstaff');
    const catalog = magicWeaponCatalog[tabKey] || [];
    const tabHtml = magicKeys.map(k => {
        const wt = WEAPON_TYPES.find(w => w.key === k);
        return `<button type="button" class="shop-subtab ${k === tabKey ? 'active' : ''}" onclick="currentMagicShopTab='${k}';renderMagicShop(document.getElementById('modalContent'))">${wt ? wt.icon + ' ' + wt.name : k}</button>`;
    }).join('');
    const reqStr = (item) => {
        const p = [];
        if (item.levelReq > 0) p.push(`LV.${item.levelReq}`);
        if (item.attackReq > 0) p.push(`Атака ${item.attackReq}`);
        if (item.defenseReq > 0) p.push(`Защита ${item.defenseReq}`);
        return p.length ? p.join(', ') : '—';
    };
    container.innerHTML = `
        <h2>🔮 ${cityLocations.magicShop.name}</h2>
        ${mainTabsHtml}
        <div class="shop-subtabs">${tabHtml}</div>
        <div class="shop-items-grid">
            ${catalog.map((item, idx) => {
                const meets = meetsItemRequirements(item);
                const canBuy = meets && gameState.player.gold >= item.price;
                const req = reqStr(item);
                return `
                <div class="shop-item-card">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        <div class="shop-item-stat">+${item.attack} к атаке</div>
                        <div class="shop-item-req">Треб.: ${req}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyMagicShopItem('${tabKey}', ${idx})" ${!canBuy ? 'disabled' : ''}>Купить</button>
                </div>
            `;
            }).join('')}
        </div>
        ${cityNpcSectionHtml('magicShop')}
    `;
}

function buyMagicShopItem(typeKey, itemIndex) {
    buildMagicWeaponCatalog();
    const list = magicWeaponCatalog[typeKey];
    if (!list || !list[itemIndex]) return;
    const item = list[itemIndex];
    if (!meetsItemRequirements(item)) return;
    if (gameState.player.gold < item.price) return;
    gameState.player.gold -= item.price;
    const bought = normalizeItem({
        id: Date.now() + Math.random(),
        name: item.name,
        icon: item.icon,
        type: 'weapon',
        rarity: item.rarity || 'common',
        attack: item.attack || 0,
        defense: 0,
        value: item.price,
        levelReq: item.levelReq,
        attackReq: item.attackReq,
        defenseReq: item.defenseReq
    });
    if (isHighRarity(bought.rarity) && !bought.hidden) {
        const req = getBlacksmithRequiredLevelForRarity(bought.rarity);
        const tpl = getHiddenPropertyTemplateForItem(`magic_shop_${typeKey}_${itemIndex}_${bought.name}`);
        bought.hidden = { discovered: false, requiredBlacksmithLevel: req, short: tpl.short, full: tpl.full };
    }
    if (!addItemToInventory(bought)) {
        addLog(`❌ Инвентарь полон!`);
        gameState.player.gold += item.price;
    } else {
        addLog(`Куплено: ${bought.name}`);
    }
    updateUI();
    renderInventory();
    renderMagicShop(document.getElementById('modalContent'));
    saveGame();
}

function renderJewelerShop(container) {
    buildJewelerCatalog();
    const mainTabsHtml = `
        <div class="shop-main-tabs">
            <button type="button" class="shop-main-tab ${currentJewelerShopMode === 'buy' ? 'active' : ''}" onclick="currentJewelerShopMode='buy';renderJewelerShop(document.getElementById('modalContent'))">Купить</button>
            <button type="button" class="shop-main-tab ${currentJewelerShopMode === 'sell' ? 'active' : ''}" onclick="currentJewelerShopMode='sell';renderJewelerShop(document.getElementById('modalContent'))">Продать</button>
        </div>`;
    if (currentJewelerShopMode === 'sell') {
        const accs = gameState.player.inventory.map((it, i) => it && it.type === 'accessory' ? { item: it, index: i } : null).filter(Boolean);
        container.innerHTML = `
            <h2>💍 ${cityLocations.jewelerShop.name}</h2>
            ${mainTabsHtml}
            <div class="shop-items-grid">
                ${accs.length ? accs.map(({ item, index }) => {
                    const val = (item.value != null ? item.value : item.price) || 0;
                    const sellGold = Math.max(1, Math.floor(val * 0.5));
                    return `
                    <div class="shop-item-card">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${item.icon} ${item.name}</div>
                            <div class="shop-item-stat">+${item.attack || 0} атака, +${item.defense || 0} защита</div>
                            <div class="shop-item-price">Продажа: 💰 ${formatCurrency(sellGold)}</div>
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="sellItemToShop('jewelerShop', ${index})">Продать</button>
                    </div>`;
                }).join('') : '<p>Нет аксессуаров для продажи.</p>'}
            </div>
            ${cityNpcSectionHtml('jewelerShop')}
        `;
        return;
    }
    const catalog = Array.isArray(jewelerCatalog) ? jewelerCatalog : [];
    container.innerHTML = `
        <h2>💍 ${cityLocations.jewelerShop.name}</h2>
        ${mainTabsHtml}
        <div class="shop-items-grid">
            ${catalog.map((item, idx) => {
                const canBuy = gameState.player.gold >= item.price;
                const slotName = item.accessorySlot === 'ring' ? 'Кольцо' : item.accessorySlot === 'necklace' ? 'Ожерелье' : item.accessorySlot === 'bracelet' ? 'Браслет' : item.accessorySlot === 'earring' ? 'Серьги' : 'Аксессуар';
                return `
                <div class="shop-item-card">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        <div class="shop-item-stat">${slotName} · +${item.attack || 0} атака, +${item.defense || 0} защита</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyJewelerItem(${idx})" ${!canBuy ? 'disabled' : ''}>Купить</button>
                </div>
            `;
            }).join('')}
        </div>
        ${cityNpcSectionHtml('jewelerShop')}
    `;
}

function buyJewelerItem(itemIndex) {
    buildJewelerCatalog();
    const list = Array.isArray(jewelerCatalog) ? jewelerCatalog : [];
    const item = list[itemIndex];
    if (!item || gameState.player.gold < item.price) return;
    gameState.player.gold -= item.price;
    const bought = normalizeItem({
        id: Date.now() + Math.random(),
        name: item.name,
        icon: item.icon,
        type: 'accessory',
        accessorySlot: item.accessorySlot || 'ring',
        rarity: item.rarity || 'common',
        attack: item.attack || 0,
        defense: item.defense || 0,
        value: item.price
    });
    if (addItemToInventory(bought)) {
        addLog(`Куплено: ${bought.name}`);
    } else {
        addLog(`❌ Инвентарь полон!`);
        gameState.player.gold += item.price;
    }
    updateUI();
    renderInventory();
    renderJewelerShop(document.getElementById('modalContent'));
    saveGame();
}

function renderGrocerShop(container) {
    const mainTabsHtml = `
        <div class="shop-main-tabs">
            <button type="button" class="shop-main-tab ${currentGrocerShopMode === 'sell' ? 'active' : ''}" onclick="currentGrocerShopMode='sell';renderGrocerShop(document.getElementById('modalContent'))">Продать</button>
        </div>`;
    const others = gameState.player.inventory.map((it, i) => it && it.type !== 'weapon' && it.type !== 'armor' && it.type !== 'accessory' ? { item: it, index: i } : null).filter(Boolean);
    container.innerHTML = `
        <h2>🧺 ${cityLocations.grocerShop.name}</h2>
        ${mainTabsHtml}
        <div class="shop-items-grid">
            ${others.length ? others.map(({ item, index }) => {
                const val = (item.value != null ? item.value : item.price) || 0;
                const sellGold = Math.max(1, Math.floor(val * 0.5));
                return `
                <div class="shop-item-card">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">Продажа: 💰 ${formatCurrency(sellGold)}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="sellItemToShop('grocerShop', ${index})">Продать</button>
                </div>`;
            }).join('') : '<p>Нет предметов для продажи (ресурсы, материалы, зелья).</p>'}
        </div>
        ${cityNpcSectionHtml('grocerShop')}
    `;
}

function buyWeaponShopItem(typeKey, itemIndex) {
    buildWeaponCatalog();
    const list = weaponCatalog[typeKey];
    if (!list || !list[itemIndex]) return;
    const item = list[itemIndex];
    if (!meetsItemRequirements(item)) return;
    if (gameState.player.gold < item.price) return;
    gameState.player.gold -= item.price;
    const bought = normalizeItem({
        id: Date.now() + Math.random(),
        name: item.name,
        icon: item.icon,
        type: 'weapon',
        rarity: item.rarity || 'common',
        attack: item.attack || 0,
        defense: 0,
        value: item.price,
        levelReq: item.levelReq,
        attackReq: item.attackReq,
        defenseReq: item.defenseReq
    });
    if (['weapon','armor','accessory'].includes(bought.type) && isHighRarity(bought.rarity) && !bought.hidden) {
        const req = getBlacksmithRequiredLevelForRarity(bought.rarity);
        const tpl = getHiddenPropertyTemplateForItem(`weapon_shop_${typeKey}_${itemIndex}_${bought.name}`);
        bought.hidden = { discovered: false, requiredBlacksmithLevel: req, short: tpl.short, full: tpl.full };
    }
    if (!addItemToInventory(bought)) {
        addLog(`❌ Инвентарь полон!`);
        gameState.player.gold += item.price;
    } else {
        addLog(`Куплено: ${bought.name}`);
    }
    updateUI();
    renderInventory();
    renderWeaponShop(document.getElementById('modalContent'));
    saveGame();
}

function buyArmorerItem(typeKey, itemIndex) {
    buildArmorerCatalog();
    const list = armorerCatalog[typeKey];
    if (!list || !list[itemIndex]) return;
    const item = list[itemIndex];
    if (!meetsItemRequirements(item)) return;
    if (gameState.player.gold < item.price) return;
    gameState.player.gold -= item.price;
    const bought = normalizeItem({
        id: Date.now() + Math.random(),
        name: item.name,
        icon: item.icon,
        type: 'armor',
        rarity: item.rarity || 'common',
        attack: 0,
        defense: item.defense || 0,
        value: item.price,
        levelReq: item.levelReq,
        attackReq: item.attackReq,
        defenseReq: item.defenseReq
    });
    if (['weapon','armor','accessory'].includes(bought.type) && isHighRarity(bought.rarity) && !bought.hidden) {
        const req = getBlacksmithRequiredLevelForRarity(bought.rarity);
        const tpl = getHiddenPropertyTemplateForItem(`armorer_shop_${typeKey}_${itemIndex}_${bought.name}`);
        bought.hidden = { discovered: false, requiredBlacksmithLevel: req, short: tpl.short, full: tpl.full };
    }
    if (!addItemToInventory(bought)) {
        addLog(`❌ Инвентарь полон!`);
        gameState.player.gold += item.price;
    } else {
        addLog(`Куплено: ${bought.name}`);
    }
    updateUI();
    renderInventory();
    renderArmorerShop(document.getElementById('modalContent'));
    saveGame();
}

function formatPotionEffect(item) {
    const parts = [];
    if (item.hpRestore) parts.push(`Восстанавливает ${item.hpRestore} HP`);
    if (item.hpRestorePercent) parts.push(`+${item.hpRestorePercent}% от макс. HP`);
    if (item.xpBonus) parts.push(`+${item.xpBonus} опыта`);
    if (item.attackBuff) parts.push(`+${item.attackBuff} к атаке на ${item.attackBuffTurns || 3} хода`);
    if (item.defenseBuff) parts.push(`+${item.defenseBuff} к защите на ${item.defenseBuffTurns || 3} хода`);
    if (item.critBuff) parts.push(`+${item.critBuff}% крит. на ${item.critBuffTurns || 3} хода`);
    if (item.curePoison) parts.push('Снимает отравление');
    return parts.length ? parts.join('. ') : '';
}

// Рендер магазина (аптека и др.)
function renderShop(shopKey, container) {
    const shop = shops[shopKey];
    container.innerHTML = `
        <h2>${cityLocations[shopKey].name}</h2>
        <div class="modal-section">
            <h3>Товары</h3>
            ${shop.map((item, idx) => {
                const eff = formatPotionEffect(item);
                const desc = item.description || '';
                return `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${item.icon} ${item.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(item.price)}</div>
                        ${eff ? `<div>${eff}</div>` : ''}
                        ${item.attack ? `<div>+${item.attack} к атаке</div>` : ''}
                        ${item.defense ? `<div>+${item.defense} к защите</div>` : ''}
                        ${desc ? `<div class="shop-item-description" style="margin-top:6px;opacity:.85;font-size:.9em">${desc}</div>` : ''}
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyShopItem('${shopKey}', ${idx})" 
                            ${gameState.player.gold < item.price ? 'disabled' : ''}>
                        Купить
                    </button>
                </div>
            `;
            }).join('')}
        </div>
        ${cityNpcSectionHtml(shopKey)}
    `;
}

// Рендер кузницы (профессия кузнеца + раскрытие скрытых свойств)
function renderBlacksmith(container) {
    const conf = professionsConfig.blacksmith;
    const prof = gameState.player.professions?.blacksmith || { level: 0, xp: 0, xpNeeded: professionXpNeededForLevel(conf, 0) };
    const atMax = prof.level >= PROFESSION_MAX_LEVEL;
    const trainingCost = 100 * (prof.level + 1);
    const revealCandidates = gameState.player.inventory
        .map((it, idx) => ({ it, idx }))
        .filter(x => x.it && x.it.hidden && !x.it.hidden.discovered);

    container.innerHTML = `
        <h2>⚒️ Кузница Эйзергейта</h2>
        <div class="modal-section">
            <h3>Профессия: Кузнец</h3>
            <div class="bank-info">
                <div class="bank-info-row"><span>Уровень:</span><span>${prof.level} / ${PROFESSION_MAX_LEVEL}</span></div>
                <div class="bank-info-row"><span>Опыт:</span><span>${atMax ? 'Макс.' : `${prof.xp}/${prof.xpNeeded}`}</span></div>
            </div>
            <button class="sao-btn sao-btn-action" onclick="trainBlacksmith()" ${(atMax || gameState.player.gold < trainingCost) ? 'disabled' : ''}>
                ${atMax ? 'Макс. уровень' : `Тренировать кузнеца (${formatCurrency(trainingCost)})`}
            </button>
        </div>
        <div class="modal-section">
            <h3>Раскрытие скрытых свойств</h3>
            ${revealCandidates.length === 0 ? '<p>Нет предметов со скрытыми свойствами для раскрытия.</p>' : ''}
            ${revealCandidates.map(({ it, idx }) => {
                const req = it.hidden.requiredBlacksmithLevel;
                const can = prof.level >= req;
                const fee = Math.floor(50 * (itemRarity[it.rarity]?.multiplier || 1));
                return `
                    <div class="shop-item-modal">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${it.icon} ${it.name} <span style="color:${itemRarity[it.rarity]?.color}">[${itemRarity[it.rarity]?.name}]</span></div>
                            <div class="shop-item-price">Требуется кузнец: LV.${req} • Цена: ${formatCurrency(fee)}</div>
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="blacksmithRevealItem(${idx})" ${(!can || gameState.player.gold < fee) ? 'disabled' : ''}>
                            Раскрыть
                        </button>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function trainBlacksmith() {
    const prof = gameState.player.professions.blacksmith;
    if (prof.level >= PROFESSION_MAX_LEVEL) return;
    const cost = 100 * (prof.level + 1);
    if (gameState.player.gold < cost) return;
    gameState.player.gold -= cost;
    gainProfessionXp('blacksmith', 1);
    updateUI();
    renderBlacksmith(document.getElementById('modalContent'));
    saveGame();
}

function blacksmithRevealItem(inventoryIndex) {
    const it = gameState.player.inventory[inventoryIndex];
    if (!it?.hidden) return;
    const prof = gameState.player.professions.blacksmith;
    const req = it.hidden.requiredBlacksmithLevel;
    const fee = Math.floor(50 * (itemRarity[it.rarity]?.multiplier || 1));
    if (prof.level < req) return;
    if (gameState.player.gold < fee) return;
    gameState.player.gold -= fee;
    it.hidden.discovered = true;
    addLog(`⚒️ Кузнец раскрыл скрытое свойство у предмета: ${it.name}`);
    addLog(`📜 ${canSeeHiddenFullText() ? it.hidden.full : it.hidden.short}`);
    renderInventory();
    renderBlacksmith(document.getElementById('modalContent'));
    updateUI();
    saveGame();
}

// Покупка предмета в магазине
function buyShopItem(shopKey, itemIndex) {
    const item = shops[shopKey][itemIndex];
    if (gameState.player.gold >= item.price) {
        gameState.player.gold -= item.price;
        
        if (item.type === 'weapon' || item.type === 'armor' || item.type === 'accessory') {
            const bought = normalizeItem({
                id: Date.now() + Math.random(),
                name: item.name,
                icon: item.icon,
                type: item.type,
                rarity: item.rarity || 'common',
                attack: item.attack || 0,
                defense: item.defense || 0,
                value: item.price
            });

            // если когда-нибудь появятся товары rare+ — сразу поддержим скрытые свойства
            if (['weapon', 'armor', 'accessory'].includes(bought.type) && isHighRarity(bought.rarity) && !bought.hidden) {
                const req = getBlacksmithRequiredLevelForRarity(bought.rarity);
                const tpl = getHiddenPropertyTemplateForItem(`shop_${shopKey}_${itemIndex}_${bought.name}`);
                bought.hidden = { discovered: false, requiredBlacksmithLevel: req, short: tpl.short, full: tpl.full };
            }

            if (!addItemToInventory(bought)) {
                addLog(`❌ Инвентарь полон!`);
                gameState.player.gold += item.price;
            } else {
                addLog(`Куплено: ${bought.name}`);
            }
        } else if (item.type === 'potion') {
            const bought = normalizeItem({
                id: Date.now() + Math.random(),
                name: item.name,
                icon: item.icon,
                type: 'potion',
                rarity: item.rarity || 'common',
                value: item.price,
                hpRestore: item.hpRestore || 0,
                hpRestorePercent: item.hpRestorePercent || 0,
                xpBonus: item.xpBonus || 0,
                attackBuff: item.attackBuff || 0,
                defenseBuff: item.defenseBuff || 0,
                critBuff: item.critBuff || 0,
                attackBuffTurns: item.attackBuffTurns || 0,
                defenseBuffTurns: item.defenseBuffTurns || 0,
                critBuffTurns: item.critBuffTurns || 0,
                curePoison: !!item.curePoison
            });
            if (!addItemToInventory(bought)) {
                addLog(`❌ Инвентарь полон!`);
                gameState.player.gold += item.price;
            } else {
                addLog(`Куплено: ${bought.name}`);
            }
        } else if (item.type === 'consumable') {
            const bought = normalizeItem({
                id: Date.now() + Math.random(),
                name: item.name,
                icon: item.icon,
                type: 'material',
                rarity: item.rarity || 'common',
                value: item.price
            });
            if (!addItemToInventory(bought)) {
                addLog(`❌ Инвентарь полон!`);
                gameState.player.gold += item.price;
            } else {
                addLog(`Куплено: ${bought.name}`);
            }
        }
        
        updateUI();
        renderInventory();
        if (shopKey === 'potionShop') renderShop(shopKey, document.getElementById('modalContent'));
        saveGame();
    }
}

// Рендер банка
function renderBank(container) {
    container.innerHTML = `
        <h2>🏦 Банк Эйзергейта</h2>
        <div class="bank-info">
            <div class="bank-info-row">
                <span>Наличные:</span>
                <span>💰 ${formatCurrency(gameState.player.gold)}</span>
            </div>
            <div class="bank-info-row">
                <span>На счету:</span>
                <span>💰 ${formatCurrency(gameState.player.bankGold)}</span>
            </div>
            <div class="bank-info-row">
                <span>Долг:</span>
                <span style="color: #ff4444">💰 ${formatCurrency(gameState.player.debt)}</span>
            </div>
        </div>
        <div class="bank-actions">
            <div class="bank-input-group">
                <input type="number" id="bankAmount" placeholder="Сумма" min="1">
                <button class="sao-btn sao-btn-action" onclick="bankDeposit()">Положить</button>
            </div>
            <div class="bank-input-group">
                <input type="number" id="bankWithdrawAmount" placeholder="Сумма" min="1">
                <button class="sao-btn sao-btn-action" onclick="bankWithdraw()">Снять</button>
            </div>
            <div class="bank-input-group">
                <input type="number" id="loanAmount" placeholder="Сумма кредита" min="100" max="10000">
                <button class="sao-btn sao-btn-action" onclick="takeLoan()">Взять кредит</button>
            </div>
            <button class="sao-btn sao-btn-action" onclick="payDebt()">Погасить долг</button>
        </div>
        ${cityNpcSectionHtml('bank')}
    `;
}

// Банковские операции
function bankDeposit() {
    const amount = parseInt(document.getElementById('bankAmount').value);
    if (amount > 0 && amount <= gameState.player.gold) {
        gameState.player.gold -= amount;
        gameState.player.bankGold += amount;
        addLog(`Положено в банк: ${formatCurrency(amount)}`);
        updateUI();
        renderBank(document.getElementById('modalContent'));
        saveGame();
    }
}

function bankWithdraw() {
    const amount = parseInt(document.getElementById('bankWithdrawAmount').value);
    if (amount > 0 && amount <= gameState.player.bankGold) {
        gameState.player.bankGold -= amount;
        gameState.player.gold += amount;
        addLog(`Снято со счета: ${formatCurrency(amount)}`);
        updateUI();
        renderBank(document.getElementById('modalContent'));
        saveGame();
    }
}

function takeLoan() {
    const amount = parseInt(document.getElementById('loanAmount').value);
    if (amount >= 100 && amount <= 10000 && gameState.player.debt === 0) {
        gameState.player.gold += amount;
        gameState.player.debt = Math.floor(amount * 1.2); // 20% процентов
        addLog(`Взят кредит: ${formatCurrency(amount)} (к возврату: ${formatCurrency(gameState.player.debt)})`);
        updateUI();
        renderBank(document.getElementById('modalContent'));
        saveGame();
    }
}

function payDebt() {
    if (gameState.player.debt > 0 && gameState.player.gold >= gameState.player.debt) {
        gameState.player.gold -= gameState.player.debt;
        gameState.player.debt = 0;
        addLog('Долг погашен!');
        updateUI();
        renderBank(document.getElementById('modalContent'));
        saveGame();
    }
}

function hasBoat() {
    return (gameState.player.vehicles || []).some(v => v && (v.name === 'Лодка' || v.name === 'Корабль' || v.name === 'Галеон'));
}
function hasShip() {
    return (gameState.player.vehicles || []).some(v => v && (v.name === 'Корабль' || v.name === 'Галеон'));
}
function getAvailableFishingSpots() {
    const out = ['shore'];
    if (hasBoat()) out.push('reef');
    if (hasShip()) out.push('open_sea');
    return out;
}

function doFishing(spotKey) {
    const spots = getAvailableFishingSpots();
    if (!spots.includes(spotKey)) return;
    const pool = FISH_DATABASE.filter(f => f.spots && f.spots.includes(spotKey));
    if (!pool.length) return;
    const tackle = gameState.player.equippedTackle || {};
    const catchBonus = (tackle.catchBonus || 0) + (gameState.player.luck || 0) * 0.5;
    const rarityBonus = tackle.rarityBonus || 0;
    let total = 0;
    pool.forEach(f => { total += (f.weight || 10) + (RARITY_ORDER.indexOf(f.rarity) >= RARITY_ORDER.indexOf('rare') ? rarityBonus : 0); });
    let r = Math.random() * total;
    let chosen = pool[0];
    for (const f of pool) {
        r -= (f.weight || 10) + (RARITY_ORDER.indexOf(f.rarity) >= RARITY_ORDER.indexOf('rare') ? rarityBonus : 0);
        if (r <= 0) { chosen = f; break; }
    }
    const mul = itemRarity[chosen.rarity]?.multiplier || 1;
    gameState.player.fishInventory.push({
        id: chosen.id,
        name: chosen.name,
        icon: chosen.icon,
        rarity: chosen.rarity,
        basePrice: chosen.basePrice,
        sellPrice: Math.floor(chosen.basePrice * mul * 0.7)
    });
    gainProfessionXp('fisherman', 1);
    updateFishQuests(chosen);
    addLog(`🎣 Поймана ${chosen.icon} ${chosen.name} [${(itemRarity[chosen.rarity]?.name || chosen.rarity)}]`);
    updateUI();
    renderPort(document.getElementById('modalContent'));
    saveGame();
}

function sellAllFish() {
    const inv = gameState.player.fishInventory || [];
    if (!inv.length) return;
    let sum = 0;
    inv.forEach(f => { sum += f.sellPrice || Math.floor((f.basePrice || 0) * (itemRarity[f.rarity]?.multiplier || 1) * 0.7); });
    gameState.player.gold += sum;
    gameState.player.fishInventory = [];
    addLog(`💰 Продано рыбы Касуми на ${formatCurrency(sum)}`);
    updateUI();
    renderPort(document.getElementById('modalContent'));
    saveGame();
}

function buyTackle(tackleId) {
    const t = TACKLE_CONFIG.find(x => x.id === tackleId);
    if (!t || gameState.player.gold < t.price) return;
    gameState.player.gold -= t.price;
    gameState.player.equippedTackle = { id: t.id, name: t.name, icon: t.icon, catchBonus: t.catchBonus, rarityBonus: t.rarityBonus };
    addLog(`🎣 Экипирована снасть: ${t.name}`);
    updateUI();
    renderPort(document.getElementById('modalContent'));
    saveGame();
}

// Рендер порта
function renderPort(container) {
    const vehicles = [
        { name: 'Лодка', icon: '🚤', price: 500, speed: 1 },
        { name: 'Корабль', icon: '⛵', price: 2000, speed: 2 },
        { name: 'Галеон', icon: '🚢', price: 5000, speed: 3 }
    ];
    const spots = getAvailableFishingSpots();
    const fishInv = gameState.player.fishInventory || [];
    const tackle = gameState.player.equippedTackle;
    const fishSection = `
        <div class="modal-section">
            <h3>🎣 Рыболовство</h3>
            <p style="opacity:.85;font-size:.9em;margin-bottom:8px">Локации: Берег (всегда). Рейд — с лодкой/кораблём. Открытое море — с кораблём или галеоном.</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
                ${spots.map(sk => {
                    const sp = FISHING_SPOTS[sk];
                    return `<button class="sao-btn sao-btn-action" onclick="doFishing('${sk}')">Ловить: ${sp.name}</button>`;
                }).join('')}
            </div>
            <div class="bank-info-row"><span>Снасть:</span><span>${tackle ? `${tackle.icon} ${tackle.name}` : 'нет'}</span></div>
            <div class="bank-info-row"><span>Улов:</span><span>${fishInv.length} шт.</span></div>
            ${fishInv.length ? `<button class="sao-btn sao-btn-action" onclick="sellAllFish()" style="margin-top:8px">Продать весь улов Касуми</button>` : ''}
        </div>
        <div class="modal-section">
            <h3>Снасти (у Рыбака Касуми)</h3>
            ${TACKLE_CONFIG.map(t => {
                const have = tackle && tackle.id === t.id;
                const canBuy = !have && gameState.player.gold >= t.price;
                return `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${t.icon} ${t.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(t.price)} • +${t.catchBonus}% улов, +${t.rarityBonus}% редкая</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyTackle('${t.id}')" ${canBuy ? '' : 'disabled'}>
                        ${have ? 'Экипировано' : 'Купить'}
                    </button>
                </div>`;
            }).join('')}
        </div>
    `;
    container.innerHTML = `
        <h2>⚓ Порт Эйзергейта</h2>
        <div class="modal-section">
            <h3>Транспорт</h3>
            ${vehicles.map(vehicle => `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${vehicle.icon} ${vehicle.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(vehicle.price)}</div>
                        <div>Скорость: ${vehicle.speed}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyVehicle('${vehicle.name}', ${vehicle.price}, '${vehicle.icon}')" 
                            ${gameState.player.gold < vehicle.price ? 'disabled' : ''}>
                        Купить
                    </button>
                </div>
            `).join('')}
        </div>
        ${gameState.player.vehicles.length > 0 ? `
            <div class="modal-section">
                <h3>Ваш транспорт</h3>
                ${gameState.player.vehicles.map(v => `${v.icon} ${v.name}`).join(', ')}
            </div>
        ` : ''}
        ${fishSection}
        ${cityNpcSectionHtml('port')}
    `;
}

function buyVehicle(name, price, icon) {
    if (gameState.player.gold >= price) {
        gameState.player.gold -= price;
        gameState.player.vehicles.push({ name, icon, price });
        addLog(`Куплен транспорт: ${name}`);
        updateUI();
        renderPort(document.getElementById('modalContent'));
        saveGame();
    }
}

// Рендер жилого района
function renderResidential(container) {
    const properties = [
        { name: 'Комната', icon: '🏠', price: 1000, description: 'Небольшая комната в таверне' },
        { name: 'Квартира', icon: '🏘️', price: 5000, description: 'Уютная квартира в центре' },
        { name: 'Дом', icon: '🏡', price: 20000, description: 'Просторный дом с садом' }
    ];
    
    container.innerHTML = `
        <h2>🏘️ Жилой район</h2>
        <div class="modal-section">
            <h3>Недвижимость</h3>
            ${properties.map(prop => `
                <div class="shop-item-modal">
                    <div class="shop-item-info">
                        <div class="shop-item-name">${prop.icon} ${prop.name}</div>
                        <div class="shop-item-price">💰 ${formatCurrency(prop.price)}</div>
                        <div>${prop.description}</div>
                    </div>
                    <button class="sao-btn sao-btn-action" onclick="buyProperty('${prop.name}', ${prop.price})" 
                            ${gameState.player.gold < prop.price ? 'disabled' : ''}>
                        Купить
                    </button>
                </div>
            `).join('')}
        </div>
        ${cityNpcSectionHtml('residential')}
    `;
}

function buyProperty(name, price) {
    if (gameState.player.gold >= price) {
        gameState.player.gold -= price;
        addLog(`Куплена недвижимость: ${name}`);
        updateUI();
        saveGame();
    }
}

function buyPlot() {
    const plot = gameState.player.landPlot || {};
    if (plot.purchased) return;
    const price = FARM_PLOT.initialPrice;
    if (gameState.player.gold < price) return;
    gameState.player.gold -= price;
    plot.purchased = true;
    plot.size = 1;
    plot.buildings = [];
    gainProfessionXp('farmer', 2);
    addLog('🌾 Куплен земельный участок под фермерство.');
    updateUI();
    renderAdministration(document.getElementById('modalContent'));
    saveGame();
}

function expandPlot() {
    const plot = gameState.player.landPlot || {};
    if (!plot.purchased || plot.size >= FARM_PLOT.maxSize) return;
    const cost = FARM_PLOT.expandPricePerTile * plot.size;
    if (gameState.player.gold < cost) return;
    gameState.player.gold -= cost;
    plot.size++;
    gainProfessionXp('farmer', 1);
    addLog(`🌾 Участок расширен до ${plot.size} клеток.`);
    updateUI();
    renderAdministration(document.getElementById('modalContent'));
    saveGame();
}

function buildOnPlot(key) {
    const plot = gameState.player.landPlot || {};
    if (!plot.purchased || !Array.isArray(plot.buildings)) return;
    const cfg = FARM_BUILDINGS[key];
    if (!cfg || plot.buildings.includes(key)) return;
    if (cfg.classRestriction && cfg.classRestriction !== gameState.player.class) return;
    if (plot.buildings.length >= plot.size) return;
    if (gameState.player.gold < cfg.cost) return;
    gameState.player.gold -= cfg.cost;
    plot.buildings.push(key);
    gainProfessionXp('farmer', 3);
    addLog(`🌾 Построено: ${cfg.name}`);
    updateUI();
    renderAdministration(document.getElementById('modalContent'));
    saveGame();
}

function renderAdministration(container) {
    const plot = gameState.player.landPlot || {};
    const gb = getGuildBuffs();
    const farmLines = [];
    if (gb.maxHPBonus) farmLines.push(`Макс. HP: +${gb.maxHPBonus}`);
    const buyPlotHtml = !plot.purchased
        ? `<button class="sao-btn sao-btn-action" onclick="buyPlot()" ${gameState.player.gold < FARM_PLOT.initialPrice ? 'disabled' : ''}>
            Купить участок (${formatCurrency(FARM_PLOT.initialPrice)})
           </button>`
        : `
            <div class="bank-info">
                <div class="bank-info-row"><span>Участок:</span><span>${plot.size} / ${FARM_PLOT.maxSize} клеток</span></div>
                <div class="bank-info-row"><span>Построек:</span><span>${(plot.buildings || []).length}</span></div>
            </div>
            <button class="sao-btn sao-btn-action" onclick="expandPlot()"
                ${plot.size >= FARM_PLOT.maxSize || gameState.player.gold < FARM_PLOT.expandPricePerTile * plot.size ? 'disabled' : ''}>
                Расширить (${formatCurrency(FARM_PLOT.expandPricePerTile * plot.size)})
            </button>`;
    const buildList = Object.entries(FARM_BUILDINGS).map(([k, cfg]) => {
        const built = (plot.buildings || []).includes(k);
        const canBuild = !built && (plot.buildings || []).length < (plot.size || 1) && (!cfg.classRestriction || cfg.classRestriction === gameState.player.class) && gameState.player.gold >= cfg.cost;
        const classNote = cfg.classRestriction ? ` [${characterClasses[cfg.classRestriction]?.name || cfg.classRestriction}]` : '';
        return `
            <div class="shop-item-modal">
                <div class="shop-item-info">
                    <div class="shop-item-name">${cfg.icon} ${cfg.name}${classNote}</div>
                    <div class="shop-item-price">💰 ${formatCurrency(cfg.cost)}</div>
                    <div>${cfg.buff.attack ? `Атака +${Math.round((cfg.buff.attack || 0) * 100)}%` : ''} ${cfg.buff.defense ? `Защита +${Math.round((cfg.buff.defense || 0) * 100)}%` : ''} ${cfg.buff.maxHP ? `Макс. HP +${cfg.buff.maxHP}` : ''} ${cfg.buff.gold ? `Золото +${Math.round((cfg.buff.gold || 0) * 100)}%` : ''} ${cfg.buff.crit ? `Крит +${Math.round((cfg.buff.crit || 0) * 100)}%` : ''}</div>
                </div>
                <button class="sao-btn sao-btn-action" onclick="buildOnPlot('${k}')" ${canBuild ? '' : 'disabled'}>${built ? 'Построено' : 'Строить'}</button>
            </div>`;
    }).join('');
    container.innerHTML = `
        <h2>🏛️ Администрация города</h2>
        <div class="modal-section">
            <h3>Земельный участок (фермерство)</h3>
            ${buyPlotHtml}
            ${farmLines.length ? `<div class="bank-info" style="margin-top:10px">Баффы участка: ${farmLines.join(', ')}</div>` : ''}
        </div>
        ${plot.purchased ? `
        <div class="modal-section">
            <h3>Постройки</h3>
            ${buildList}
        </div>
        ` : ''}
        ${cityNpcSectionHtml('administration')}
    `;
}

// Рендер гильдии
function renderGuild(container) {
    const g = gameState.guild || {};
    const buffs = getGuildBuffs();
    const hasGuild = !!g.created;

    const buffLines = [];
    if (buffs.attackMul > 1) buffLines.push(`Атака: +${Math.round((buffs.attackMul - 1) * 100)}%`);
    if (buffs.defenseMul > 1) buffLines.push(`Защита: +${Math.round((buffs.defenseMul - 1) * 100)}%`);
    if (buffs.expMul > 1) buffLines.push(`Опыт: +${Math.round((buffs.expMul - 1) * 100)}%`);
    if (buffs.goldMul > 1) buffLines.push(`Колл: +${Math.round((buffs.goldMul - 1) * 100)}%`);
    if (buffs.critBonus > 0) buffLines.push(`Крит. шанс: +${Math.round(buffs.critBonus * 100)}%`);

    const buildingsHtml = Object.keys(guildBuildingsConfig).map(key => {
        const conf = guildBuildingsConfig[key];
        const b = g.buildings?.[key] || { level: 0, npcs: 0 };
        const lvl = b.level || 0;
        const terr = g.territoryLevel || 0;
        const maxLvl = conf.maxLevel;
        const cost = conf.baseCost * (lvl + 1) * (1 + terr * 0.5);
        const canUpgrade = hasGuild && lvl < maxLvl && gameState.player.gold >= cost;
        const npcMax = lvl;
        const npcCount = b.npcs || 0;
        const hireCost = 150 * (lvl || 1);
        const canHire = hasGuild && lvl > 0 && npcCount < npcMax && gameState.player.gold >= hireCost;

        return `
            <div class="shop-item-modal">
                <div class="shop-item-info">
                    <div class="shop-item-name">${conf.icon} ${conf.name}</div>
                    <div class="shop-item-price">Уровень: ${lvl}/${maxLvl}</div>
                    <div class="shop-item-description">
                        НПС: ${npcCount}/${npcMax || 0}${npcMax === 0 ? ' (нужно построить здание)' : ''}
                    </div>
                </div>
                <div>
                    <button class="sao-btn sao-btn-action" onclick="upgradeGuildBuilding('${key}')" 
                        ${!canUpgrade ? 'disabled' : ''}>
                        Улучшить (${formatCurrency(Math.floor(cost))})
                    </button>
                    <button class="sao-btn sao-btn-action" onclick="hireGuildNpc('${key}')" 
                        ${!canHire ? 'disabled' : ''} style="margin-top:6px;">
                        Нанять НПС (${formatCurrency(hireCost)})
                    </button>
                </div>
            </div>
        `;
    }).join('');

    const terrCost = 1000 * ( (g.territoryLevel || 0) + 1 );
    const canUpgradeTerr = hasGuild && gameState.player.gold >= terrCost;

    container.innerHTML = `
        <h2>🏛️ Территория гильдии${hasGuild && g.name ? `: ${g.name}` : ''}</h2>
        <div class="modal-section">
            <h3>${hasGuild ? 'Управление гильдией' : 'Создание гильдии'}</h3>
            ${hasGuild ? `
                <p>Уровень гильдии: ${g.level} • Уровень территории: ${g.territoryLevel}</p>
                <button class="sao-btn sao-btn-action" onclick="renameGuild()">Переименовать гильдию</button>
            ` : `
                <p>Создайте собственную гильдию, чтобы получать территорию, строить здания и получать бафы.</p>
                <button class="sao-btn sao-btn-primary" onclick="joinGuild()">Создать гильдию</button>
            `}
        </div>
        <div class="modal-section">
            <h3>Территория</h3>
            <p>Уровень территории влияет на максимальный уровень построек и стоимость их улучшения.</p>
            <button class="sao-btn sao-btn-action" onclick="upgradeGuildTerritory()"
                ${!canUpgradeTerr ? 'disabled' : ''}>
                Улучшить территорию (до ${ (g.territoryLevel || 0) + 1 }) за ${formatCurrency(terrCost)}
            </button>
        </div>
        <div class="modal-section">
            <h3>Постройки (карта территории)</h3>
            ${guildMapHtml(g)}
            ${buildingsHtml}
        </div>
        <div class="modal-section">
            <h3>Бонусы гильдии</h3>
            ${buffLines.length ? buffLines.map(l => `<div>${l}</div>`).join('') : '<p>Пока нет активных бонусов. Постройте и улучшите здания.</p>'}
        </div>
        ${cityNpcSectionHtml('guild')}
    `;
}

function joinGuild() {
    if (gameState.guild.created) return;
    const name = prompt('Введите название гильдии:', 'Новая гильдия');
    if (name === null) return;
    const trimmed = name.trim() || 'Безымянная гильдия';
    gameState.guild.created = true;
    gameState.guild.name = trimmed;
    gameState.guild.level = 1;
    gameState.guild.territoryLevel = 0;
    addLog(`🏛️ Создана гильдия: "${trimmed}"`);
    saveGame();
    renderGuild(document.getElementById('modalContent'));
}

function renameGuild() {
    if (!gameState.guild.created) return;
    const name = prompt('Новое название гильдии:', gameState.guild.name || 'Новая гильдия');
    if (name === null) return;
    const trimmed = name.trim() || gameState.guild.name || 'Безымянная гильдия';
    gameState.guild.name = trimmed;
    addLog(`🏛️ Гильдия переименована в "${trimmed}"`);
    saveGame();
    renderGuild(document.getElementById('modalContent'));
}

function upgradeGuildTerritory() {
    if (!gameState.guild.created) return;
    const g = gameState.guild;
    const cost = 1000 * (g.territoryLevel + 1);
    if (gameState.player.gold < cost) return;
    gameState.player.gold -= cost;
    g.territoryLevel += 1;
    addLog(`🌐 Уровень территории гильдии повышен до ${g.territoryLevel}`);
    saveGame();
    renderGuild(document.getElementById('modalContent'));
    updateUI();
}

function guildMapHtml(g) {
    const b = g.buildings || {};
    const cells = Object.keys(guildBuildingsConfig).map(key => {
        const conf = guildBuildingsConfig[key];
        const lvl = b[key]?.level || 0;
        const builtClass = lvl > 0 ? 'built' : '';
        return `
            <div class="guild-map-cell ${builtClass}">
                <div class="guild-map-icon">${conf.icon}</div>
                <div class="guild-map-name">${conf.name}</div>
                <div class="guild-map-level">${lvl > 0 ? `Уровень: ${lvl}` : 'Не построено'}</div>
            </div>
        `;
    }).join('');
    return `<div class="guild-map">${cells}</div>`;
}

function upgradeGuildBuilding(key) {
    if (!gameState.guild.created) return;
    const conf = guildBuildingsConfig[key];
    if (!conf) return;
    const g = gameState.guild;
    const terr = g.territoryLevel || 0;
    const b = g.buildings[key] || { level: 0, npcs: 0 };
    const lvl = b.level || 0;
    if (lvl >= conf.maxLevel) return;
    const cost = conf.baseCost * (lvl + 1) * (1 + terr * 0.5);
    if (gameState.player.gold < cost) return;
    gameState.player.gold -= cost;
    b.level += 1;
    g.buildings[key] = b;
    addLog(`🏗️ Постройка "${conf.name}" улучшена до уровня ${b.level}`);
    saveGame();
    renderGuild(document.getElementById('modalContent'));
    updateUI();
}

function hireGuildNpc(key) {
    if (!gameState.guild.created) return;
    const conf = guildBuildingsConfig[key];
    if (!conf) return;
    const g = gameState.guild;
    const b = g.buildings[key] || { level: 0, npcs: 0 };
    const lvl = b.level || 0;
    if (lvl <= 0) return;
    const npcMax = lvl;
    if (b.npcs >= npcMax) return;
    const hireCost = 150 * lvl;
    if (gameState.player.gold < hireCost) return;
    gameState.player.gold -= hireCost;

    const npc = generateGuildNpc(key, b.npcs + 1);
    g.npcs = g.npcs || [];
    g.npcs.push(npc);
    b.npcs += 1;
    g.buildings[key] = b;

    addLog(`👥 В гильдию нанят НПС: ${npc.name} (${npc.role}) в "${conf.name}"`);
    saveGame();
    renderGuild(document.getElementById('modalContent'));
    updateUI();
}

function generateGuildNpc(buildingKey, index) {
    const baseNames = ['Арин', 'Лира', 'Кейл', 'Мори', 'Сиан', 'Тарин', 'Елена', 'Риан', 'Фрей', 'Калла'];
    const name = baseNames[Math.floor(Math.random() * baseNames.length)] + ` #${index}`;
    const rolesByBuilding = {
        hall: 'Администратор гильдии',
        forge: 'Помощник кузнеца',
        barracks: 'Инструктор',
        farm: 'Работник ферм',
        library: 'Библиотекарь'
    };
    const role = rolesByBuilding[buildingKey] || 'Член гильдии';
    return {
        id: `guild_npc_${buildingKey}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        name,
        role,
        building: buildingKey
    };
}

// Вход в подземелье
function enterDungeon() {
    // Останавливаем отдых, если он был активен
    if (gameState.restState.isResting) {
        stopResting();
    }
    gameState.currentLocation = 'dungeon';
    if (!gameState.currentDungeon) {
        gameState.currentDungeon = 1;
        gameState.currentDungeonFloor = 1;
    }
    document.getElementById('cityView').classList.add('hidden');
    document.getElementById('combatView').classList.remove('hidden');
    renderDungeonFloors();
    updateUI();
}

// Рендер локаций подземелья
function renderDungeonFloors() {
    const container = document.getElementById('dungeonLocations');
    container.innerHTML = '';
    
    dungeonFloors.forEach(floor => {
        const card = document.createElement('div');
        const isLocked = gameState.player.level < floor.minLevel;
        const isCurrent = gameState.currentDungeonFloor === floor.id;
        
        card.className = `dungeon-location-card ${isLocked ? 'locked' : ''} ${isCurrent ? 'current' : ''}`;
        card.innerHTML = `
            <div class="dungeon-location-icon">${floor.icon}</div>
            <div class="dungeon-location-name">${floor.name}</div>
            <div class="dungeon-location-level">Уровень: ${floor.minLevel}+</div>
        `;
        
        if (!isLocked) {
            card.addEventListener('click', () => enterDungeonFloor(floor.id));
        }
        
        container.appendChild(card);
    });
    
    document.getElementById('dungeonTitle').textContent = `Подземелье - Этаж ${gameState.currentDungeonFloor}`;
}

// Вход на этаж подземелья
function enterDungeonFloor(floorId) {
    gameState.currentDungeonFloor = floorId;
    const floor = dungeonFloors.find(f => f.id === floorId);
    if (!floor) return;
    
    generateEnemyForFloor(floor);
    renderDungeonFloors();
    updateUI();
}

// Генерация врага для этажа
function generateEnemyForFloor(floor) {
    let mobKey;
    const rand = Math.random();
    
    if (rand < 0.7 && floor.mobs.length > 0) {
        // Обычный моб
        mobKey = floor.mobs[Math.floor(Math.random() * floor.mobs.length)];
    } else if (rand < 0.95 && floor.eliteMobs.length > 0) {
        // Элитный моб
        mobKey = floor.eliteMobs[Math.floor(Math.random() * floor.eliteMobs.length)];
    } else if (floor.boss) {
        // Босс
        mobKey = floor.boss;
    } else {
        mobKey = floor.mobs[0];
    }
    
    const mobData = mobDatabase[mobKey];
    if (!mobData) return;
    
    // Определяем, нужно ли применять автолевелинг
    // Боссы никогда не прокачиваются автоматически
    // На локациях с minLevel < 20 мобы не прокачиваются автоматически
    // На локациях с minLevel >= 20 мобы прокачиваются вместе с игроком
    const isBoss = mobData.type === 'boss';
    const shouldAutoLevel = !isBoss && floor.minLevel >= 20;
    
    // Используем уровень игрока только если включен автолевелинг, иначе уровень 1
    const mobLevel = shouldAutoLevel ? gameState.player.level : 1;
    const levelMultiplier = 1 + (mobLevel - 1) * 0.3;
    const rarityMultiplier = mobData.type === 'elite' ? 2 : mobData.type === 'boss' ? 5 : 1;
    
    gameState.enemy = {
        key: mobKey,
        name: mobData.name,
        icon: mobData.icon,
        type: mobData.type,
        level: mobLevel,
        hp: Math.floor(mobData.baseHP * levelMultiplier * rarityMultiplier),
        maxHP: Math.floor(mobData.baseHP * levelMultiplier * rarityMultiplier),
        hpBars: mobData.hpBars || 1,
        currentHPBar: mobData.hpBars || 1,
        attack: Math.floor(mobData.baseAttack * levelMultiplier * rarityMultiplier),
        defense: Math.floor(mobData.baseDefense * levelMultiplier * rarityMultiplier),
        goldReward: Math.floor(mobData.goldReward * levelMultiplier * rarityMultiplier),
        xpReward: Math.floor(mobData.xpReward * levelMultiplier * rarityMultiplier),
        loot: mobData.loot || []
    };
    
    // Добавить в энциклопедию
    if (!gameState.player.mobEncyclopedia[mobKey]) {
        gameState.player.mobEncyclopedia[mobKey] = {
            ...mobData,
            key: mobKey,
            locations: [floor.name],
            kills: 0
        };
    } else {
        if (!gameState.player.mobEncyclopedia[mobKey].locations.includes(floor.name)) {
            gameState.player.mobEncyclopedia[mobKey].locations.push(floor.name);
        }
    }
    
    updateEnemyDisplay();
}

// Обновление отображения врага
function updateEnemyDisplay() {
    if (!gameState.enemy) return;
    
    const iconEl = document.getElementById('enemyIcon');
    const key = gameState.enemy.key;
    const icon = gameState.enemy.icon || '👹';
    const art = key && mobArt[key];
    if (iconEl) {
        if (art) {
            iconEl.innerHTML = `<img src="${art}" alt="" class="enemy-portrait" onerror="this.style.display='none';var s=this.nextElementSibling;s&&(s.style.display='block')" onload="var s=this.nextElementSibling;s&&(s.style.display='none')" /><span class="enemy-icon-fallback" style="display:none">${icon}</span>`;
        } else {
            iconEl.textContent = icon;
        }
    }
    document.getElementById('enemyName').textContent = gameState.enemy.name;
    document.getElementById('enemyLevel').textContent = gameState.enemy.level;
    
    const enemyNameEl = document.getElementById('enemyName');
    if (gameState.enemy.type === 'boss') {
        enemyNameEl.classList.add('boss');
    } else {
        enemyNameEl.classList.remove('boss');
    }
    
    const typeEl = document.getElementById('enemyType');
    if (gameState.enemy.type === 'elite') {
        typeEl.textContent = 'ЭЛИТНЫЙ';
        typeEl.classList.add('elite');
    } else if (gameState.enemy.type === 'boss') {
        typeEl.textContent = 'БОСС';
        typeEl.classList.remove('elite');
    } else {
        typeEl.textContent = '';
        typeEl.classList.remove('elite');
    }
    
    // Полоски HP для босса
    const bossBarsContainer = document.getElementById('bossHPBars');
    const normalHPBar = document.getElementById('enemyHPBar');
    const normalHPText = document.getElementById('enemyHPText');
    
    if (gameState.enemy.hpBars > 1) {
        bossBarsContainer.innerHTML = '';
        const hpPerBar = gameState.enemy.maxHP / gameState.enemy.hpBars;
        
        for (let i = gameState.enemy.hpBars; i >= 1; i--) {
            const bar = document.createElement('div');
            bar.className = 'boss-hp-bar';
            
            let barHP, barMaxHP;
            if (i > gameState.enemy.currentHPBar) {
                // Полные полоски
                barHP = hpPerBar;
                barMaxHP = hpPerBar;
            } else if (i === gameState.enemy.currentHPBar) {
                // Текущая полоска
                barHP = gameState.enemy.hp - (gameState.enemy.currentHPBar - 1) * hpPerBar;
                barMaxHP = hpPerBar;
            } else {
                // Пустые полоски
                barHP = 0;
                barMaxHP = hpPerBar;
            }
            
            const barPercent = Math.max(0, Math.min(100, (barHP / barMaxHP) * 100));
            
            bar.innerHTML = `
                <div class="boss-hp-bar-fill" style="width: ${barPercent}%"></div>
                <div class="boss-hp-bar-text">${Math.floor(barHP)}/${Math.floor(barMaxHP)}</div>
            `;
            bossBarsContainer.appendChild(bar);
        }
        
        // Скрыть обычную полоску HP
        normalHPBar.style.display = 'none';
        normalHPText.style.display = 'none';
    } else {
        bossBarsContainer.innerHTML = '';
        const hpPercent = (gameState.enemy.hp / gameState.enemy.maxHP) * 100;
        normalHPBar.style.width = hpPercent + '%';
        normalHPBar.style.display = 'block';
        normalHPText.textContent = `${gameState.enemy.hp}/${gameState.enemy.maxHP}`;
        normalHPText.style.display = 'block';
    }
}

function updateEnemyDisplayPlaceholder() {
    const icon = document.getElementById('enemyIcon');
    const name = document.getElementById('enemyName');
    const level = document.getElementById('enemyLevel');
    const type = document.getElementById('enemyType');
    const bossBars = document.getElementById('bossHPBars');
    const normalHPBar = document.getElementById('enemyHPBar');
    const normalHPText = document.getElementById('enemyHPText');
    if (!name) return;
    if (icon) icon.textContent = '❓';
    name.textContent = 'Нет противника';
    name.classList.remove('boss');
    if (level) level.textContent = '—';
    if (type) { type.textContent = 'Нажмите «Атака»'; type.classList.remove('elite'); }
    if (bossBars) bossBars.innerHTML = '';
    if (normalHPBar) { normalHPBar.style.width = '0%'; normalHPBar.style.display = 'block'; }
    if (normalHPText) { normalHPText.textContent = '—'; normalHPText.style.display = 'block'; }
}

// Показать/скрыть панель «Действия» — всегда в подземелье (Атака, Автобой, Сбежать)
function updateCombatActionsPanelVisibility() {
    const el = document.getElementById('combatActionsPanel');
    if (!el) return;
    const show = gameState.currentLocation === 'dungeon';
    if (show) el.classList.remove('hidden');
    else el.classList.add('hidden');
}

// Рендер статистики
function renderStatistics(isModal = false) {
    const container = isModal ? document.getElementById('professionsListModal') : document.getElementById('statisticsList');
    if (!container) return;
    if (!gameState || !gameState.player) return; // Защита от ошибок при инициализации
    
    container.innerHTML = '';
    
    // Собираем статистику из энциклопедии мобов
    const encyclopedia = gameState.player.mobEncyclopedia || {};
    let totalMobsKilled = 0;
    let totalBossesKilled = 0;
    let totalElitesKilled = 0;
    let uniqueMobs = 0;
    let uniqueBosses = 0;
    let uniqueElites = 0;
    
    Object.values(encyclopedia).forEach(mob => {
        if (!mob) return;
        const kills = mob.kills || 0;
        if (mob.type === 'boss') {
            totalBossesKilled += kills;
            if (kills > 0) uniqueBosses++;
        } else if (mob.type === 'elite') {
            totalElitesKilled += kills;
            if (kills > 0) uniqueElites++;
        } else {
            totalMobsKilled += kills;
            if (kills > 0) uniqueMobs++;
        }
    });
    
    // Дополнительная статистика
    const totalQuestsCompleted = (gameState.quests?.completed?.length || 0);
    const totalQuestsFailed = (gameState.quests?.failed?.length || 0);
    const totalGoldEarned = (gameState.player.gold || 0) + (gameState.player.bankGold || 0);
    const totalLevel = gameState.player.level || 1;
    const totalXP = gameState.player.xp || 0;
    
    const stats = [
        { icon: '👹', label: 'Убито мобов', value: totalMobsKilled.toLocaleString(), sublabel: `Уникальных: ${uniqueMobs}` },
        { icon: '👑', label: 'Убито боссов', value: totalBossesKilled.toLocaleString(), sublabel: `Уникальных: ${uniqueBosses}` },
        { icon: '⭐', label: 'Убито элитных', value: totalElitesKilled.toLocaleString(), sublabel: `Уникальных: ${uniqueElites}` },
        { icon: '📜', label: 'Заданий выполнено', value: totalQuestsCompleted.toLocaleString() },
        { icon: '❌', label: 'Заданий провалено', value: totalQuestsFailed.toLocaleString() },
        { icon: '💰', label: 'Всего золота заработано', value: formatCurrency(totalGoldEarned) },
        { icon: '⭐', label: 'Уровень персонажа', value: totalLevel.toString() },
        { icon: '📊', label: 'Опыт персонажа', value: totalXP.toLocaleString() }
    ];
    
    stats.forEach(stat => {
        const item = document.createElement('div');
        item.className = 'skill-item';
        item.innerHTML = `
            <div class="skill-header">
                <span class="skill-name">${stat.icon} ${stat.label}</span>
                <span class="skill-level" style="color: var(--sao-green); font-size: 1.2em; font-weight: bold;">${stat.value}</span>
            </div>
            ${stat.sublabel ? `<div class="skill-description" style="opacity: 0.8; font-size: 0.9em;">${stat.sublabel}</div>` : ''}
        `;
        container.appendChild(item);
    });
}

// Рендер навыков
function renderSkills(isModal = false) {
    const container = isModal ? document.getElementById('skillsListModal') : document.getElementById('skillsList');
    if (!container) return;
    container.innerHTML = '';
    
    Object.keys(gameState.player.skills).forEach(skillKey => {
        const skill = gameState.player.skills[skillKey];
        const item = document.createElement('div');
        const isPassive = !!skill.passive;
        item.className = `skill-item ${(!isPassive && skill.currentCooldown === 0) ? 'available' : ''}`;
        item.innerHTML = `
            <div class="skill-header">
                <span class="skill-name">${skill.name}</span>
                <span class="skill-level">LV.${skill.level}</span>
            </div>
            <div class="skill-description">${skill.description}</div>
            <div class="skill-cooldown">${
                isPassive
                    ? `Прогресс: ${(skill.xp ?? 0)}/${(skill.xpNeeded ?? 0)}`
                    : (skill.currentCooldown > 0 ? `Перезарядка: ${skill.currentCooldown}` : 'Готово')
            }</div>
        `;
        if (!isPassive && skill.currentCooldown === 0) {
            item.addEventListener('click', () => useSkill(skillKey));
        }
        container.appendChild(item);
    });
}

function renderProfessions(isModal = false) {
    const container = isModal ? document.getElementById('professionsListModal') : document.getElementById('professionsList');
    if (!container) return;
    container.innerHTML = '';

    const professions = gameState.player.professions || {};
    const maxLvl = PROFESSION_MAX_LEVEL;
    Object.keys(professionsConfig).forEach(key => {
        const conf = professionsConfig[key];
        const prof = professions[key] || { level: 0, xp: 0, xpNeeded: professionXpNeededForLevel(conf, 0) };
        const item = document.createElement('div');
        item.className = 'skill-item';
        const progress = `${prof.xp}/${prof.xpNeeded}`;
        const atMax = prof.level >= maxLvl;
        const cost = 50 * (prof.level + 1);
        const canTrain = !atMax && gameState.player.gold >= cost;

        item.innerHTML = `
            <div class="skill-header">
                <span class="skill-name">${conf.icon} ${conf.name} (LV.${prof.level}/${maxLvl})</span>
                <span class="skill-level">${atMax ? 'Макс.' : progress}</span>
            </div>
            <div class="skill-description">${conf.description}</div>
            <div class="skill-cooldown">
                <button class="sao-btn sao-btn-action" style="margin-top:6px;" onclick="trainProfession('${key}')" ${canTrain ? '' : 'disabled'}>
                    ${atMax ? 'Макс. уровень' : `Тренировать (${formatCurrency(cost)})`}
                </button>
            </div>
        `;
        container.appendChild(item);
    });
    
    // Если модальное окно открыто, обновляем и его
    if (isModal) {
        const modalContainer = document.getElementById('professionsList');
        if (modalContainer) {
            modalContainer.innerHTML = container.innerHTML;
        }
    } else {
        const modalContainer = document.getElementById('professionsListModal');
        if (modalContainer) {
            modalContainer.innerHTML = container.innerHTML;
        }
    }
}

function trainProfession(key) {
    const conf = professionsConfig[key];
    if (!conf) return;
    const prof = gameState.player.professions[key];
    if (!prof) return;
    const maxLvl = typeof conf.maxLevel === 'number' ? conf.maxLevel : PROFESSION_MAX_LEVEL;
    if (prof.level >= maxLvl) return;
    const cost = 50 * (prof.level + 1);
    if (gameState.player.gold < cost) return;
    gameState.player.gold -= cost;
    gainProfessionXp(key, 1);
    updateUI();
    // Обновляем в обоих местах (обычная панель и модальное окно)
        renderStatistics(false);
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        renderProfessions(true);
    }
    saveGame();
}

// Использование навыка
function useSkill(skillKey) {
    if (gameState.currentLocation !== 'dungeon' || !gameState.enemy) return;
    
    const skill = gameState.player.skills[skillKey];
    if (skill.passive) return;
    if (skill.currentCooldown > 0) return;
    
    let damage = gameState.player.attack;
    
    if (skillKey === 'powerStrike') {
        damage = Math.floor(damage * (1.5 + skill.level * 0.1));
        addLog(`${skill.name}: ${damage} урона!`);
    } else if (skillKey === 'fireball') {
        damage = Math.floor(damage * (2 + skill.level * 0.2));
        addLog(`${skill.name}: ${damage} магического урона!`);
    } else if (skillKey === 'backstab') {
        damage = Math.floor(damage * (3 + skill.level * 0.3));
        addLog(`${skill.name}: ${damage} критического урона!`);
    } else if (skillKey === 'multiShot') {
        const shots = 2 + Math.floor(skill.level / 2);
        for (let i = 0; i < shots; i++) {
            damage = gameState.player.attack;
            gameState.enemy.hp = Math.max(0, gameState.enemy.hp - damage);
            addLog(`${skill.name}: Выстрел ${i + 1} - ${damage} урона!`);
            if (typeof sfx !== 'undefined' && sfx.hit) sfx.hit();
        }
        updateUI();
        if (gameState.enemy.hp <= 0) {
            enemyDefeated();
            return;
        }
    } else if (skillKey === 'heal') {
        const healAmount = Math.floor(gameState.player.maxHP * (0.3 + skill.level * 0.1));
        gameState.player.hp = Math.min(getEffectiveMaxHP(), gameState.player.hp + healAmount);
        addLog(`${skill.name}: +${healAmount} HP`);
        updateUI();
    }
    
    if (skillKey !== 'multiShot' && skillKey !== 'heal') {
        if (typeof sfx !== 'undefined' && sfx.hit) sfx.hit();
        gameState.enemy.hp = Math.max(0, gameState.enemy.hp - damage);
        updateUI();
        if (gameState.enemy.hp <= 0) {
            enemyDefeated();
            return;
        }
    }
    
    skill.currentCooldown = skill.cooldown;
    renderSkills(false);
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        renderSkills(true);
    }
    
    // Обработка ответного удара
    setTimeout(() => {
        if (gameState.enemy && gameState.enemy.hp > 0) {
            performCombat();
        }
    }, 500);
}

// Обновление UI
function updateUI() {
    // HUD
    document.getElementById('hudPlayerName').textContent = gameState.player.name;
    document.getElementById('hudPlayerClass').textContent = characterClasses[gameState.player.class]?.name || '';
    document.getElementById('hudPlayerLevel').textContent = gameState.player.level;
    document.getElementById('hudGold').textContent = formatCurrency(gameState.player.gold);
    document.getElementById('hudBankGold').textContent = formatCurrency(gameState.player.bankGold);
    
    // HUD: проклятие удачи (только Безклассовый)
    const curseEl = document.getElementById('hudCurseLuck');
    if (curseEl) {
        if (gameState.player.class === 'bezklass') curseEl.classList.remove('hidden');
        else curseEl.classList.add('hidden');
    }
    
    // HP бар
    const effMax = getEffectiveMaxHP();
    const hpPercent = effMax > 0 ? (gameState.player.hp / effMax) * 100 : 0;
    document.getElementById('hudHPBar').style.width = hpPercent + '%';
    document.getElementById('hudHPText').textContent = `${gameState.player.hp}/${effMax}`;
    
    // EXP бар
    const expPercent = (gameState.player.xp / gameState.player.xpNeeded) * 100;
    document.getElementById('hudEXPBar').style.width = expPercent + '%';
    document.getElementById('hudEXPText').textContent = `${gameState.player.xp}/${gameState.player.xpNeeded}`;
    
    // Статы персонажа (с учетом экипировки)
    const eq = gameState.player.equipment || { weapon: null, armor: null, accessory: null };
    const guildBuffs = getGuildBuffs();
    let totalAttack = gameState.player.attack;
    let totalDefense = gameState.player.defense;
    
    if (eq.weapon) {
        totalAttack += eq.weapon.attack || 0;
    }
    if (eq.armor) {
        totalDefense += eq.armor.defense || 0;
    }
    const acc = eq.accessories || {};
    Object.values(acc).forEach(it => { if (it) { totalAttack += it.attack || 0; totalDefense += it.defense || 0; } });

    totalAttack = Math.floor(totalAttack * guildBuffs.attackMul);
    totalDefense = Math.floor(totalDefense * guildBuffs.defenseMul);
    
    document.getElementById('playerAttack').textContent = totalAttack;
    document.getElementById('playerDefense').textContent = totalDefense;
    document.getElementById('playerCrit').textContent = gameState.player.critChance + '%';
    document.getElementById('playerStatPoints').textContent = gameState.player.statPoints || 0;
    if (document.getElementById('playerLuck')) {
        const isBez = gameState.player.class === 'bezklass';
        const labelEl = document.getElementById('playerLuckLabel');
        if (labelEl) labelEl.textContent = isBez ? 'Проклятие удачи (MAX):' : 'Удача:';
        document.getElementById('playerLuck').textContent = isBez ? 'MAX' : (gameState.player.luck || 0);
    }
    
    // Аватар (изображение класса или emoji)
    (function () {
        const el = document.getElementById('characterAvatar');
        if (!el) return;
        const cls = gameState.player.class;
        const classData = characterClasses[cls];
        const icon = classData?.icon || '⚔️';
        const art = classArt[cls];
        if (art) {
            el.innerHTML = `<img src="${art}" alt="" class="avatar-portrait" onerror="this.style.display='none';var s=this.nextElementSibling;s&&(s.style.display='block')" onload="var s=this.nextElementSibling;s&&(s.style.display='none')" /><span class="avatar-fallback" style="display:none">${icon}</span>`;
        } else {
            el.textContent = icon;
        }
    })();
    
    // Враг или заглушка «нет противника»
    if (gameState.enemy) {
        updateEnemyDisplay();
    } else if (gameState.currentLocation === 'dungeon') {
        updateEnemyDisplayPlaceholder();
    }
    
    // Панель «Действия» — всегда в подземелье (Атака, Автобой, Сбежать)
    updateCombatActionsPanelVisibility();
    
    // Обновление кулдаунов навыков
    Object.keys(gameState.player.skills).forEach(skillKey => {
        const skill = gameState.player.skills[skillKey];
        if (skill.currentCooldown > 0) {
            skill.currentCooldown--;
        }
    });
    renderSkills();
}

// Рендер инвентаря
function renderInventory() {
    const container = document.getElementById('inventoryGrid');
    if (container) {
        container.innerHTML = '';
        
        for (let i = 0; i < 50; i++) {
            const slot = document.createElement('div');
            slot.className = 'inventory-slot';
            if (gameState.player.inventory[i]) {
                const item = gameState.player.inventory[i];
                const rarityKey = item?.rarity && itemRarity[item.rarity] ? item.rarity : 'common';
                const rarityInfo = itemRarity[rarityKey] || itemRarity.common;
                
                // Создаем контейнер для иконки и счетчика
                const iconSpan = document.createElement('span');
                iconSpan.textContent = item.icon;
                iconSpan.className = 'inventory-slot-icon';
                slot.appendChild(iconSpan);
                
                // Добавляем счетчик стака если предмет стакается и count > 1
                if (item.stackable && item.count > 1) {
                    const countSpan = document.createElement('span');
                    countSpan.className = 'inventory-slot-count';
                    countSpan.textContent = item.count;
                    slot.appendChild(countSpan);
                }
                
                const hiddenText = getVisibleHiddenText(item);
                slot.title = `${item.name} [${rarityInfo.name}]${item.count > 1 ? ` x${item.count}` : ''}${hiddenText ? `\n${hiddenText}` : ''}`;
                slot.classList.add(rarityInfo.class);
                slot.addEventListener('click', () => openItemInspect(i));
                slot.addEventListener('mouseenter', (e) => showItemTooltip(item, e));
                slot.addEventListener('mousemove', (e) => moveItemTooltip(e));
                slot.addEventListener('mouseleave', () => hideItemTooltip());
            } else {
                slot.classList.add('empty');
            }
            container.appendChild(slot);
        }
    }
    
    // Обновление в модальном окне, если оно открыто
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        renderInventoryModal();
    }
    
    // Обновление экипировки
    renderEquipment();
    if (modal && !modal.classList.contains('hidden')) {
        renderEquipmentModal();
    }
}

// ===== Осмотр предмета (SAO-style) =====
let currentInspect = null; // { source: 'inventory', index } | { source:'equipment', slot }

function closeItemInspect() {
    currentInspect = null;
    document.getElementById('itemInspectModal')?.classList.add('hidden');
}

function openItemInspect(index) {
    const item = gameState.player.inventory[index];
    if (!item) return;
    currentInspect = { source: 'inventory', index };
    renderItemInspect();
    document.getElementById('itemInspectModal')?.classList.remove('hidden');
}

function openEquipmentInspect(slot) {
    const eq = gameState.player.equipment || {};
    const item = ACCESSORY_SLOTS.includes(slot) ? (eq.accessories && eq.accessories[slot]) : eq[slot];
    if (!item) return;
    currentInspect = { source: 'equipment', slot };
    renderItemInspect();
    document.getElementById('itemInspectModal')?.classList.remove('hidden');
}

function getInspectedItem() {
    if (!currentInspect) return null;
    if (currentInspect.source === 'inventory') return gameState.player.inventory[currentInspect.index] || null;
    if (currentInspect.source === 'equipment') {
        const slot = currentInspect.slot;
        if (ACCESSORY_SLOTS.includes(slot)) return (gameState.player.equipment.accessories && gameState.player.equipment.accessories[slot]) || null;
        return gameState.player.equipment[slot] || null;
    }
    return null;
}

function formatDelta(n) {
    if (n === 0) return '<span style="opacity:.65">0</span>';
    const cls = n > 0 ? 'delta-pos' : 'delta-neg';
    const sign = n > 0 ? '+' : '';
    return `<span class="${cls}">${sign}${n}</span>`;
}

function getEquippedForType(type) {
    if (!['weapon', 'armor', 'accessory'].includes(type)) return null;
    return gameState.player.equipment[type] || null;
}

function renderItemInspect() {
    const content = document.getElementById('itemInspectContent');
    if (!content) return;
    const item = getInspectedItem();
    if (!item) {
        closeItemInspect();
        return;
    }

    const rarity = itemRarity[item.rarity] || itemRarity.common;
    const rarityName = rarity.name;
    const rarityColor = rarity.color;

    const typeLabels = {
        weapon: 'Оружие',
        armor: 'Броня',
        accessory: 'Аксессуар',
        material: 'Ресурс',
        potion: 'Зелье'
    };
    const typeLabel = typeLabels[item.type] || 'Предмет';
    
    // Получаем категорию предмета
    const category = (typeof itemCategories !== 'undefined' && item.category && itemCategories[item.category]) ? itemCategories[item.category] : null;
    const categoryText = category ? ` • Тип: ${category.name}` : '';

    const hiddenText = getVisibleHiddenText(item);
    const hasHidden = !!item.hidden;
    const hiddenDiscovered = !!item.hidden?.discovered;
    const reqLvl = item.hidden?.requiredBlacksmithLevel;

    const canEquip = ['weapon', 'armor', 'accessory'].includes(item.type);
    const canUse = item.type === 'potion';
    const canUnequip = currentInspect?.source === 'equipment' && canEquip;

    const equipped = getEquippedForType(item.type);
    const compareAttack = (item.attack || 0) - (equipped?.attack || 0);
    const compareDefense = (item.defense || 0) - (equipped?.defense || 0);

    const equippedRarity = equipped ? (itemRarity[equipped.rarity] || itemRarity.common) : null;
    const equippedHiddenText = equipped ? getVisibleHiddenText(equipped) : '';
    const equippedHasHidden = !!equipped?.hidden;
    const equippedHiddenDiscovered = !!equipped?.hidden?.discovered;

    content.innerHTML = `
        <div class="item-card">
            <div class="item-card-header">
                <div class="item-card-title">
                    <div class="item-card-icon">${item.icon}</div>
                    <div>
                        <div class="item-card-name" style="color:${rarityColor}">${item.name}</div>
                        <div class="item-card-rarity" style="color:${rarityColor}">${rarityName} • ${typeLabel}${categoryText}</div>
                    </div>
                </div>
                <div style="text-align:right; color: var(--sao-text-dim); font-size: 0.9em;">
                    <div>Цена: ${formatCurrency(item.value ?? 0)}</div>
                </div>
            </div>

            <div class="item-card-body">
                <div class="item-card-section">
                    <h3>Характеристики</h3>
                    ${item.attack ? `<div class="item-stat-row"><span>Атака</span><span>+${item.attack}</span></div>` : ''}
                    ${item.defense ? `<div class="item-stat-row"><span>Защита</span><span>+${item.defense}</span></div>` : ''}
                    ${(item.type === 'potion' && formatPotionEffect(item)) ? `<div class="item-hidden">${formatPotionEffect(item)}</div>` : ''}
                    ${(!item.attack && !item.defense && item.type !== 'potion') ? `<div class="item-hidden">Нет боевых характеристик.</div>` : ''}
                    ${(!item.attack && !item.defense && item.type === 'potion' && !formatPotionEffect(item)) ? `<div class="item-hidden">Нет эффектов.</div>` : ''}
                </div>

                <div class="item-card-section">
                    <h3>Скрытые свойства</h3>
                    ${hasHidden ? `
                        <div class="item-hidden">
                            ${hiddenDiscovered ? (hiddenText || '(пусто)') : (gameState.player.class === 'bezklass' ? 'Скрытое свойство: ?????' : 'Недоступно для просмотра.')}
                        </div>
                        <div class="item-hidden-note">
                            ${hiddenDiscovered ? '' : `Кузнец может раскрыть (требуется LV.${reqLvl}).`}
                            ${gameState.player.class === 'bezklass' ? '<br>Безклассовый видит полное описание после раскрытия.' : ''}
                        </div>
                    ` : `<div class="item-hidden">У предмета нет скрытых свойств.</div>`}
                </div>
            </div>

            ${canEquip ? `
            <div class="compare-grid">
                <div class="compare-card">
                    <div class="compare-card-title">
                        <span>Выбранный</span>
                        <span style="color:${rarityColor}">${rarityName}</span>
                    </div>
                    <div class="item-stat-row"><span>Имя</span><span style="color:${rarityColor}">${item.icon} ${item.name}</span></div>
                    <div class="item-stat-row ${compareAttack !== 0 ? `stat-changed ${compareAttack < 0 ? 'neg' : ''}` : ''}">
                        <span>Атака</span><span>+${item.attack || 0}</span>
                    </div>
                    <div class="item-stat-row ${compareDefense !== 0 ? `stat-changed ${compareDefense < 0 ? 'neg' : ''}` : ''}">
                        <span>Защита</span><span>+${item.defense || 0}</span>
                    </div>
                    <div class="item-stat-row"><span>Δ Атака</span><span>${formatDelta(compareAttack)}</span></div>
                    <div class="item-stat-row"><span>Δ Защита</span><span>${formatDelta(compareDefense)}</span></div>
                </div>

                <div class="compare-card">
                    <div class="compare-card-title">
                        <span>Надето</span>
                        <span>${equipped ? `<span style="color:${equippedRarity.color}">${equippedRarity.name}</span>` : ''}</span>
                    </div>
                    ${equipped ? `
                        <div class="item-stat-row"><span>Имя</span><span style="color:${equippedRarity.color}">${equipped.icon} ${equipped.name}</span></div>
                        <div class="item-stat-row"><span>Атака</span><span>+${equipped.attack || 0}</span></div>
                        <div class="item-stat-row"><span>Защита</span><span>+${equipped.defense || 0}</span></div>
                        <div class="item-stat-row"><span>Скрытое</span><span>${equippedHasHidden ? (equippedHiddenDiscovered ? '✓' : '—') : '—'}</span></div>
                        ${equippedHasHidden ? `
                            <div class="item-hidden" style="margin-top:8px;">${equippedHiddenDiscovered ? (equippedHiddenText || '(пусто)') : (gameState.player.class === 'bezklass' ? 'Скрытое свойство: ?????' : 'Недоступно для просмотра.')}</div>
                        ` : ''}
                    ` : `
                        <div class="compare-empty">Ничего не надето в этот слот.</div>
                    `}
                </div>
            </div>
            ` : ''}

            <div class="item-actions">
                ${canEquip ? `<button class="sao-btn sao-btn-action" onclick="equipFromInspect()">Экипировать</button>` : ''}
                ${canUnequip ? `<button class="sao-btn sao-btn-action" onclick="unequipFromInspect()">Снять</button>` : ''}
                ${canUse ? `<button class="sao-btn sao-btn-action" onclick="useFromInspect()">Использовать</button>` : ''}
                <button class="sao-btn sao-btn-action" onclick="closeItemInspect()">Закрыть</button>
            </div>
        </div>
    `;
}

function equipFromInspect() {
    if (!currentInspect || currentInspect.source !== 'inventory') return;
    const item = gameState.player.inventory[currentInspect.index];
    if (!item) return;
    if (!['weapon', 'armor', 'accessory'].includes(item.type)) return;
    
    // Сохраняем информацию о том, что модальное окно персонажа открыто
    const characterModal = document.getElementById('characterTabsModal');
    const wasModalOpen = characterModal && !characterModal.classList.contains('hidden');
    
    useInventoryItem(currentInspect.index);
    closeItemInspect();
    
    // Если модальное окно персонажа было открыто, переключаемся на вкладку "Экипировка"
    // (useInventoryItem уже должен был это сделать, но на всякий случай проверяем еще раз)
    if (wasModalOpen && characterModal && !characterModal.classList.contains('hidden')) {
        const tabs = ['professions', 'skills', 'inventory', 'equipment', 'quests'];
        tabs.forEach(t => {
            const b = document.getElementById('characterTabModalBtn' + t.charAt(0).toUpperCase() + t.slice(1));
            const p = document.getElementById('characterTabModal' + t.charAt(0).toUpperCase() + t.slice(1));
            if (b) b.classList.toggle('active', t === 'equipment');
            if (p) p.classList.toggle('active', t === 'equipment');
        });
        renderCharacterTabContent('equipment');
    }
}

function useFromInspect() {
    if (!currentInspect || currentInspect.source !== 'inventory') return;
    const item = gameState.player.inventory[currentInspect.index];
    if (!item) return;
    if (item.type !== 'potion') return;
    useInventoryItem(currentInspect.index);
    closeItemInspect();
}

function unequipFromInspect() {
    if (!currentInspect || currentInspect.source !== 'equipment') return;
    const slot = currentInspect.slot;
    const item = gameState.player.equipment?.[slot];
    if (!item) return;
    gameState.player.equipment[slot] = null;
    if (!addItemToInventory(item)) {
        addLog(`❌ Инвентарь полон! Не удалось снять ${item.name}`);
        gameState.player.equipment[slot] = item; // Возвращаем обратно
    } else {
        addLog(`Снято: ${item.name}`);
    }
    renderInventory();
    updateUI();
    saveGame();
    closeItemInspect();
}

// ===== Tooltip =====
function showItemTooltip(item, e) {
    const tooltip = document.getElementById('itemTooltip');
    if (!tooltip || !item) return;
    const rarity = itemRarity[item.rarity] || itemRarity.common;

    const typeLabels = { weapon: 'Оружие', armor: 'Броня', accessory: 'Аксессуар', material: 'Ресурс', potion: 'Зелье' };
    const typeLabel = typeLabels[item.type] || 'Предмет';
    
    // Получаем категорию предмета
    const category = (typeof itemCategories !== 'undefined' && item.category && itemCategories[item.category]) ? itemCategories[item.category] : null;
    const categoryText = category ? ` • Тип: ${category.name}` : '';

    const hiddenText = getVisibleHiddenText(item);
    const equipped = getEquippedForType(item.type);
    const canCompare = ['weapon', 'armor', 'accessory'].includes(item.type);
    const dAtk = (item.attack || 0) - (equipped?.attack || 0);
    const dDef = (item.defense || 0) - (equipped?.defense || 0);

    tooltip.innerHTML = `
        <div class="tooltip-title">
            <div class="tooltip-icon">${item.icon}</div>
            <div>
                <div class="tooltip-name" style="color:${rarity.color}">${item.name}</div>
                <div class="tooltip-sub" style="color:${rarity.color}">${rarity.name} • ${typeLabel}${categoryText}</div>
            </div>
        </div>
        <div class="tooltip-stats">
            ${item.attack ? `<div class="tooltip-row"><span>Атака</span><span>+${item.attack}</span></div>` : ''}
            ${item.defense ? `<div class="tooltip-row"><span>Защита</span><span>+${item.defense}</span></div>` : ''}
            ${(!item.attack && !item.defense) ? `<div class="tooltip-hint">Нет боевых статов.</div>` : ''}
            ${hiddenText ? `<div class="tooltip-hint">${hiddenText}</div>` : ''}
        </div>
        ${canCompare ? `
            <div class="tooltip-compare">
                <div class="tooltip-row"><span>Δ Атака</span><span>${formatDelta(dAtk)}</span></div>
                <div class="tooltip-row"><span>Δ Защита</span><span>${formatDelta(dDef)}</span></div>
            </div>
        ` : ''}
        <div class="tooltip-hint">Клик: осмотр</div>
    `;

    tooltip.classList.remove('hidden');
    moveItemTooltip(e);
}

function moveItemTooltip(e) {
    const tooltip = document.getElementById('itemTooltip');
    if (!tooltip || tooltip.classList.contains('hidden')) return;
    const pad = 14;
    const maxX = window.innerWidth - tooltip.offsetWidth - 8;
    const maxY = window.innerHeight - tooltip.offsetHeight - 8;
    const x = Math.min(maxX, e.clientX + pad);
    const y = Math.min(maxY, e.clientY + pad);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
}

function hideItemTooltip() {
    const tooltip = document.getElementById('itemTooltip');
    if (!tooltip) return;
    tooltip.classList.add('hidden');
}

const ACCESSORY_SLOTS = ['ring1', 'ring2', 'necklace', 'bracelet1', 'bracelet2', 'earring1', 'earring2'];
const ACCESSORY_SLOT_TO_KIND = { ring1: 'ring', ring2: 'ring', necklace: 'necklace', bracelet1: 'bracelet', bracelet2: 'bracelet', earring1: 'earring', earring2: 'earring' };
const ACCESSORY_KIND_TO_SLOTS = { ring: ['ring1', 'ring2'], necklace: ['necklace'], bracelet: ['bracelet1', 'bracelet2'], earring: ['earring1', 'earring2'] };

// Рендер экипировки
function renderEquipment() {
    // Обновляем обычную панель экипировки
    const weaponSlot = document.getElementById('equipWeapon');
    const armorSlot = document.getElementById('equipArmor');
    const eq = gameState.player.equipment || {};
    const acc = eq.accessories || {};

    if (weaponSlot) {
        weaponSlot.textContent = eq.weapon ? eq.weapon.icon : '-';
        weaponSlot.className = eq.weapon ? 'equip-slot-item equipped' : 'equip-slot-item';
        weaponSlot.onmouseenter = null;
        weaponSlot.onmousemove = null;
        weaponSlot.onmouseleave = null;
        if (eq.weapon) {
            const it = eq.weapon;
            weaponSlot.onmouseenter = (e) => showItemTooltip(it, e);
            weaponSlot.onmousemove = (e) => moveItemTooltip(e);
            weaponSlot.onmouseleave = () => hideItemTooltip();
        }
    }

    if (armorSlot) {
        armorSlot.textContent = eq.armor ? eq.armor.icon : '-';
        armorSlot.className = eq.armor ? 'equip-slot-item equipped' : 'equip-slot-item';
        armorSlot.onmouseenter = null;
        armorSlot.onmousemove = null;
        armorSlot.onmouseleave = null;
        if (eq.armor) {
            const it = eq.armor;
            armorSlot.onmouseenter = (e) => showItemTooltip(it, e);
            armorSlot.onmousemove = (e) => moveItemTooltip(e);
            armorSlot.onmouseleave = () => hideItemTooltip();
        }
    }

    ACCESSORY_SLOTS.forEach(slotKey => {
        const slotEl = document.getElementById('equip' + slotKey.charAt(0).toUpperCase() + slotKey.slice(1));
        if (!slotEl) return;
        const it = acc[slotKey];
        slotEl.textContent = it ? it.icon : '-';
        slotEl.className = it ? 'equip-slot-item equipped' : 'equip-slot-item';
        slotEl.onmouseenter = null;
        slotEl.onmousemove = null;
        slotEl.onmouseleave = null;
        if (it) {
            slotEl.onmouseenter = (e) => showItemTooltip(it, e);
            slotEl.onmousemove = (e) => moveItemTooltip(e);
            slotEl.onmouseleave = () => hideItemTooltip();
        }
    });
    
    // Обновляем модальное окно, если оно открыто
    const modal = document.getElementById('characterTabsModal');
    if (modal && !modal.classList.contains('hidden')) {
        renderEquipmentModal();
    }
}

// Использование предмета из инвентаря
function useInventoryItem(index) {
    const item = gameState.player.inventory[index];
    if (!item) return;
    
    if (item.type === 'weapon' || item.type === 'armor') {
        const oldItem = gameState.player.equipment[item.type];
        
        // Если предмет в стаке, создаем копию для экипировки
        let itemToEquip = item;
        if (item.stackable && item.count > 1) {
            itemToEquip = { ...item };
            itemToEquip.count = 1;
            itemToEquip.stackable = false; // Экипированный предмет не стакается
            item.count -= 1;
            if (item.count <= 0) {
                gameState.player.inventory.splice(index, 1);
            }
        } else {
            gameState.player.inventory.splice(index, 1);
        }
        
        gameState.player.equipment[item.type] = itemToEquip;
        
        if (oldItem) {
            if (!addItemToInventory(oldItem)) {
                // Если не поместилось, возвращаем новое и оставляем старое
                gameState.player.equipment[item.type] = oldItem;
                // Возвращаем предмет обратно в инвентарь
                if (item.stackable && item.count > 0) {
                    item.count += 1;
                } else {
                    gameState.player.inventory.splice(index, 0, item);
                }
                addLog(`❌ Инвентарь полон! Не удалось экипировать ${item.name}`);
                renderInventory();
                updateUI();
                saveGame();
                return;
            }
        }
        addLog(`Экипировано: ${itemToEquip.name}`);
        renderInventory();
        updateUI();
        saveGame();
        
        // Переключаемся на вкладку "Экипировка" в модальном окне
        const modal = document.getElementById('characterTabsModal');
        if (modal && !modal.classList.contains('hidden')) {
            const tabs = ['professions', 'skills', 'inventory', 'equipment', 'quests'];
            tabs.forEach(t => {
                const b = document.getElementById('characterTabModalBtn' + t.charAt(0).toUpperCase() + t.slice(1));
                const p = document.getElementById('characterTabModal' + t.charAt(0).toUpperCase() + t.slice(1));
                if (b) b.classList.toggle('active', t === 'equipment');
                if (p) p.classList.toggle('active', t === 'equipment');
            });
            renderCharacterTabContent('equipment');
        }
    } else if (item.type === 'accessory') {
        const acc = gameState.player.equipment.accessories || {};
        const kind = (item.accessorySlot || 'ring').replace(/1|2$/, '') || 'ring';
        const slots = ACCESSORY_KIND_TO_SLOTS[kind] || ACCESSORY_KIND_TO_SLOTS.ring;
        let targetSlot = null;
        for (const s of slots) {
            if (!acc[s]) { targetSlot = s; break; }
        }
        if (!targetSlot) targetSlot = slots[0];
        const oldItem = acc[targetSlot];
        
        // Аксессуары не стакаются, поэтому просто экипируем
        gameState.player.equipment.accessories[targetSlot] = item;
        gameState.player.inventory.splice(index, 1);
        
        if (oldItem) {
            if (!addItemToInventory(oldItem)) {
                // Если не поместилось, возвращаем новое и оставляем старое
                gameState.player.equipment.accessories[targetSlot] = oldItem;
                gameState.player.inventory.splice(index, 0, item);
                addLog(`❌ Инвентарь полон! Не удалось экипировать ${item.name}`);
                renderInventory();
                updateUI();
                saveGame();
                return;
            }
        }
        addLog(`Экипировано: ${item.name}`);
        renderInventory();
        updateUI();
        saveGame();
        
        // Переключаемся на вкладку "Экипировка" в модальном окне
        const modal = document.getElementById('characterTabsModal');
        if (modal && !modal.classList.contains('hidden')) {
            const tabs = ['professions', 'skills', 'inventory', 'equipment', 'quests'];
            tabs.forEach(t => {
                const b = document.getElementById('characterTabModalBtn' + t.charAt(0).toUpperCase() + t.slice(1));
                const p = document.getElementById('characterTabModal' + t.charAt(0).toUpperCase() + t.slice(1));
                if (b) b.classList.toggle('active', t === 'equipment');
                if (p) p.classList.toggle('active', t === 'equipment');
            });
            renderCharacterTabContent('equipment');
        }
    } else if (item.type === 'potion') {
        const effMax = getEffectiveMaxHP();
        let heal = (item.hpRestore || 0) + (item.hpRestorePercent ? Math.floor(gameState.player.maxHP * item.hpRestorePercent / 100) : 0);
        if (heal > 0) {
            gameState.player.hp = Math.min(effMax, gameState.player.hp + heal);
            addLog(`Использовано: ${item.name} (+${heal} HP)`);
        }
        if (item.xpBonus) {
            gameState.player.xp += item.xpBonus;
            addLog(`${item.name}: +${item.xpBonus} опыта`);
        }
        let turns = 0;
        const b = gameState.player.combatBuffs;
        if (item.attackBuff) { b.attack = (b.attack || 0) + item.attackBuff; turns = Math.max(turns, item.attackBuffTurns || 3); }
        if (item.defenseBuff) { b.defense = (b.defense || 0) + item.defenseBuff; turns = Math.max(turns, item.defenseBuffTurns || 3); }
        if (item.critBuff) { b.crit = (b.crit || 0) + item.critBuff; turns = Math.max(turns, item.critBuffTurns || 3); }
        if (turns > 0) b.turnsLeft = Math.max(b.turnsLeft || 0, turns);
        if (item.curePoison && gameState.player.poisoned) {
            gameState.player.poisoned = false;
            addLog('Отравление снято.');
        }
        if (!heal && !item.xpBonus && !item.attackBuff && !item.defenseBuff && !item.critBuff && !(item.curePoison && gameState.player.poisoned)) {
            addLog(`Использовано: ${item.name}`);
        }
        
        // Используем только один предмет из стака
        if (item.stackable && item.count > 1) {
            item.count -= 1;
        } else {
            // Если предмет не стакается или это последний в стаке, удаляем его
            gameState.player.inventory.splice(index, 1);
        }
        
        renderInventory();
        updateUI();
        saveGame();
    }
}

// Открыть энциклопедию
let currentEncyclopediaTab = 'classes';
let currentMobSubtab = 'normal';
let selectedEncyclopediaItem = null;

function openEncyclopedia() {
    const modal = document.getElementById('encyclopediaModal');
    if (!modal) return;
    
    modal.classList.remove('hidden');
    currentEncyclopediaTab = 'classes';
    currentMobSubtab = 'normal';
    selectedEncyclopediaItem = null;
    
    renderEncyclopedia();
}

function setEncyclopediaTab(tab) {
    currentEncyclopediaTab = tab;
    selectedEncyclopediaItem = null;
    
    // Показываем/скрываем подвкладки для мобов
    const subtabs = document.getElementById('encyclopediaMobsSubtabs');
    if (subtabs) {
        subtabs.style.display = tab === 'mobs' ? 'flex' : 'none';
    }
    
    renderEncyclopedia();
}

function setMobSubtab(subtab) {
    currentMobSubtab = subtab;
    selectedEncyclopediaItem = null;
    renderEncyclopedia();
}

function selectEncyclopediaItem(itemKey, itemType) {
    selectedEncyclopediaItem = { key: itemKey, type: itemType };
    renderEncyclopedia();
}

function renderEncyclopedia() {
    const listContainer = document.getElementById('encyclopediaList');
    const leftPage = document.getElementById('encyclopediaPageLeft');
    const rightPage = document.getElementById('encyclopediaPageRight');
    
    if (!listContainer || !leftPage || !rightPage) return;
    
    // Обновляем активные вкладки
    ['classes', 'mobs', 'bosses'].forEach(tab => {
        const btn = document.getElementById('encyclopediaTab' + tab.charAt(0).toUpperCase() + tab.slice(1));
        if (btn) btn.classList.toggle('active', tab === currentEncyclopediaTab);
    });
    
    ['normal', 'elite'].forEach(subtab => {
        const btn = document.getElementById('encyclopediaSubtab' + subtab.charAt(0).toUpperCase() + subtab.slice(1));
        if (btn) btn.classList.toggle('active', subtab === currentMobSubtab);
    });
    
    // Очищаем страницы
    leftPage.innerHTML = '';
    rightPage.innerHTML = '';
    listContainer.innerHTML = '';
    
    if (currentEncyclopediaTab === 'classes') {
        renderEncyclopediaClasses(listContainer, leftPage, rightPage);
    } else if (currentEncyclopediaTab === 'mobs') {
        renderEncyclopediaMobs(listContainer, leftPage, rightPage);
    } else if (currentEncyclopediaTab === 'bosses') {
        renderEncyclopediaBosses(listContainer, leftPage, rightPage);
    }
}

function renderEncyclopediaClasses(listContainer, leftPage, rightPage) {
    const classes = Object.entries(characterClasses);
    
    // Автоматически выбираем первый класс, если ничего не выбрано
    if (!selectedEncyclopediaItem && classes.length > 0) {
        selectedEncyclopediaItem = { key: classes[0][0], type: 'class' };
    }
    
    listContainer.innerHTML = classes.map(([key, cls]) => {
        const isSelected = selectedEncyclopediaItem?.key === key && selectedEncyclopediaItem?.type === 'class';
        return `
            <div class="encyclopedia-list-item ${isSelected ? 'selected' : ''}" onclick="selectEncyclopediaItem('${key}', 'class')">
                <span class="encyclopedia-list-icon">${cls.icon}</span>
                <span class="encyclopedia-list-name">${cls.name}</span>
            </div>
        `;
    }).join('');
    
    if (selectedEncyclopediaItem && selectedEncyclopediaItem.type === 'class') {
        const cls = characterClasses[selectedEncyclopediaItem.key];
        if (cls) {
            const art = classArt[selectedEncyclopediaItem.key];
            leftPage.innerHTML = art 
                ? `<img src="${art}" alt="${cls.name}" class="encyclopedia-portrait" />`
                : `<div class="encyclopedia-portrait-fallback">${cls.icon}</div>`;
            
            rightPage.innerHTML = `
                <div class="encyclopedia-info">
                    <h3 class="encyclopedia-title">${cls.icon} ${cls.name}</h3>
                    <div class="encyclopedia-description">${cls.description}</div>
                    <div class="encyclopedia-stats">
                        <div class="encyclopedia-stat-row">
                            <span>Атака:</span>
                            <span>${cls.stats?.attack || 10}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Защита:</span>
                            <span>${cls.stats?.defense || 5}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>HP:</span>
                            <span>${cls.stats?.maxHP || 100}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Крит. шанс:</span>
                            <span>${cls.stats?.critChance || 5}%</span>
                        </div>
                    </div>
                </div>
            `;
        }
    } else {
        leftPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите класс</div>';
        rightPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите класс для просмотра информации</div>';
    }
}

function renderEncyclopediaMobs(listContainer, leftPage, rightPage) {
    const entries = Object.entries(gameState.player.mobEncyclopedia || {});
    const filteredEntries = entries.filter(([key, mob]) => {
        if (currentMobSubtab === 'elite') {
            return mob.type === 'elite';
        } else {
            return mob.type !== 'elite' && mob.type !== 'boss';
        }
    });
    
    if (filteredEntries.length === 0) {
        listContainer.innerHTML = '<div class="encyclopedia-empty">Вы еще не встречали мобов этого типа. Отправляйтесь в подземелье!</div>';
        leftPage.innerHTML = '<div class="encyclopedia-placeholder">Нет данных</div>';
        rightPage.innerHTML = '<div class="encyclopedia-placeholder">Нет данных</div>';
        selectedEncyclopediaItem = null;
        return;
    }
    
    // Автоматически выбираем первого моба, если ничего не выбрано или выбранный не в списке
    if (!selectedEncyclopediaItem || selectedEncyclopediaItem.type !== 'mob' || 
        !filteredEntries.find(([key]) => key === selectedEncyclopediaItem.key)) {
        selectedEncyclopediaItem = { key: filteredEntries[0][0], type: 'mob' };
    }
    
    listContainer.innerHTML = filteredEntries.map(([mobKey, mob]) => {
        const isSelected = selectedEncyclopediaItem?.key === mobKey && selectedEncyclopediaItem?.type === 'mob';
        return `
            <div class="encyclopedia-list-item ${isSelected ? 'selected' : ''}" onclick="selectEncyclopediaItem('${mobKey}', 'mob')">
                <span class="encyclopedia-list-icon">${mob.icon || '👹'}</span>
                <span class="encyclopedia-list-name">${mob.name}</span>
            </div>
        `;
    }).join('');
    
    if (selectedEncyclopediaItem && selectedEncyclopediaItem.type === 'mob') {
        const mob = gameState.player.mobEncyclopedia[selectedEncyclopediaItem.key];
        if (mob) {
            const mobData = mobDatabase[selectedEncyclopediaItem.key];
            const art = mobArt[selectedEncyclopediaItem.key];
            const icon = mob.icon || mobData?.icon || '👹';
            
            leftPage.innerHTML = art
                ? `<img src="${art}" alt="${mob.name}" class="encyclopedia-portrait" />`
                : `<div class="encyclopedia-portrait-fallback">${icon}</div>`;
            
            const typeLabel = mob.type === 'boss' ? 'БОСС' : mob.type === 'elite' ? 'ЭЛИТНЫЙ' : 'ОБЫЧНЫЙ';
            const typeColor = mob.type === 'boss' ? '#ff4444' : mob.type === 'elite' ? '#ff8000' : '#00bfff';
            const level = mob.baseHP > 0 ? Math.floor(Math.log(mob.baseHP / 50) / Math.log(1.3)) + 1 : '?';
            
            const lootItems = mobData?.loot || [];
            const lootHtml = lootItems.length > 0 ? `
                <div class="encyclopedia-loot">
                    <h4>Возможный лут:</h4>
                    ${lootItems.map(loot => {
                        const rarityInfo = itemRarity[loot.rarity] || itemRarity.common;
                        return `
                            <div class="encyclopedia-loot-item">
                                <span>${loot.item}</span>
                                <span style="color: ${rarityInfo.color}">[${rarityInfo.name}] ${loot.chance}%</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            ` : '';
            
            rightPage.innerHTML = `
                <div class="encyclopedia-info">
                    <h3 class="encyclopedia-title">${icon} ${mob.name}</h3>
                    <div class="encyclopedia-type" style="color: ${typeColor}">${typeLabel}</div>
                    <div class="encyclopedia-stats">
                        <div class="encyclopedia-stat-row">
                            <span>Уровень:</span>
                            <span>${level}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>HP:</span>
                            <span>${mob.baseHP}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Атака:</span>
                            <span>${mob.baseAttack}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Защита:</span>
                            <span>${mob.baseDefense}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Убито:</span>
                            <span>${mob.kills || 0}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Локации:</span>
                            <span>${mob.locations?.join(', ') || 'Неизвестно'}</span>
                        </div>
                    </div>
                    ${lootHtml}
                </div>
            `;
        }
    } else {
        leftPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите моба</div>';
        rightPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите моба для просмотра информации</div>';
    }
}

function renderEncyclopediaBosses(listContainer, leftPage, rightPage) {
    const entries = Object.entries(gameState.player.mobEncyclopedia || {});
    const bosses = entries.filter(([key, mob]) => mob.type === 'boss');
    
    if (bosses.length === 0) {
        listContainer.innerHTML = '<div class="encyclopedia-empty">Вы еще не встречали боссов. Отправляйтесь в подземелье!</div>';
        leftPage.innerHTML = '<div class="encyclopedia-placeholder">Нет данных</div>';
        rightPage.innerHTML = '<div class="encyclopedia-placeholder">Нет данных</div>';
        selectedEncyclopediaItem = null;
        return;
    }
    
    // Автоматически выбираем первого босса, если ничего не выбрано или выбранный не в списке
    if (!selectedEncyclopediaItem || selectedEncyclopediaItem.type !== 'mob' || 
        !bosses.find(([key]) => key === selectedEncyclopediaItem.key)) {
        selectedEncyclopediaItem = { key: bosses[0][0], type: 'mob' };
    }
    
    listContainer.innerHTML = bosses.map(([bossKey, boss]) => {
        const isSelected = selectedEncyclopediaItem?.key === bossKey && selectedEncyclopediaItem?.type === 'mob';
        return `
            <div class="encyclopedia-list-item ${isSelected ? 'selected' : ''}" onclick="selectEncyclopediaItem('${bossKey}', 'mob')">
                <span class="encyclopedia-list-icon">${boss.icon || '👑'}</span>
                <span class="encyclopedia-list-name">${boss.name}</span>
            </div>
        `;
    }).join('');
    
    if (selectedEncyclopediaItem && selectedEncyclopediaItem.type === 'mob') {
        const boss = gameState.player.mobEncyclopedia[selectedEncyclopediaItem.key];
        if (boss && boss.type === 'boss') {
            const bossData = mobDatabase[selectedEncyclopediaItem.key];
            const art = mobArt[selectedEncyclopediaItem.key];
            const icon = boss.icon || bossData?.icon || '👑';
            
            leftPage.innerHTML = art
                ? `<img src="${art}" alt="${boss.name}" class="encyclopedia-portrait" />`
                : `<div class="encyclopedia-portrait-fallback">${icon}</div>`;
            
            const level = boss.baseHP > 0 ? Math.floor(Math.log(boss.baseHP / 50) / Math.log(1.3)) + 1 : '?';
            
            const lootItems = bossData?.loot || [];
            const lootHtml = lootItems.length > 0 ? `
                <div class="encyclopedia-loot">
                    <h4>Возможный лут:</h4>
                    ${lootItems.map(loot => {
                        const rarityInfo = itemRarity[loot.rarity] || itemRarity.common;
                        return `
                            <div class="encyclopedia-loot-item">
                                <span>${loot.item}</span>
                                <span style="color: ${rarityInfo.color}">[${rarityInfo.name}] ${loot.chance}%</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            ` : '';
            
            rightPage.innerHTML = `
                <div class="encyclopedia-info">
                    <h3 class="encyclopedia-title">${icon} ${boss.name}</h3>
                    <div class="encyclopedia-type" style="color: #ff4444">БОСС</div>
                    <div class="encyclopedia-stats">
                        <div class="encyclopedia-stat-row">
                            <span>Уровень:</span>
                            <span>${level}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>HP:</span>
                            <span>${boss.baseHP}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Атака:</span>
                            <span>${boss.baseAttack}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Защита:</span>
                            <span>${boss.baseDefense}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Убито:</span>
                            <span>${boss.kills || 0}</span>
                        </div>
                        <div class="encyclopedia-stat-row">
                            <span>Локации:</span>
                            <span>${boss.locations?.join(', ') || 'Неизвестно'}</span>
                        </div>
                    </div>
                    ${lootHtml}
                </div>
            `;
        }
    } else {
        leftPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите босса</div>';
        rightPage.innerHTML = '<div class="encyclopedia-placeholder">Выберите босса для просмотра информации</div>';
    }
}

// Открыть модальное окно характеристик
function openStatsModal() {
    const modal = document.getElementById('statsModal');
    const content = document.getElementById('statsModalContent');
    
    const isBez = gameState.player.class === 'bezklass';
    content.innerHTML = `
        <div class="stat-upgrade">
            <div class="stat-upgrade-info">
                <div class="stat-upgrade-name">Атака</div>
                <div class="stat-upgrade-value">Текущее: ${gameState.player.attack}</div>
            </div>
            <button class="stat-upgrade-btn" onclick="upgradeStat('attack')" ${gameState.player.statPoints < 1 ? 'disabled' : ''}>
                +1 (1 очко)
            </button>
        </div>
        <div class="stat-upgrade">
            <div class="stat-upgrade-info">
                <div class="stat-upgrade-name">Защита</div>
                <div class="stat-upgrade-value">Текущее: ${gameState.player.defense}</div>
            </div>
            <button class="stat-upgrade-btn" onclick="upgradeStat('defense')" ${gameState.player.statPoints < 1 ? 'disabled' : ''}>
                +1 (1 очко)
            </button>
        </div>
        <div class="stat-upgrade">
            <div class="stat-upgrade-info">
                <div class="stat-upgrade-name">HP</div>
                <div class="stat-upgrade-value">Текущее: ${gameState.player.maxHP}</div>
            </div>
            <button class="stat-upgrade-btn" onclick="upgradeStat('maxHP')" ${gameState.player.statPoints < 1 ? 'disabled' : ''}>
                +10 (1 очко)
            </button>
        </div>
        <div class="stat-upgrade">
            <div class="stat-upgrade-info">
                <div class="stat-upgrade-name">Крит. шанс</div>
                <div class="stat-upgrade-value">Текущее: ${gameState.player.critChance}%</div>
            </div>
            <button class="stat-upgrade-btn" onclick="upgradeStat('critChance')" ${gameState.player.statPoints < 2 ? 'disabled' : ''}>
                +1% (2 очка)
            </button>
        </div>
        ${isBez ? `
            <div class="stat-upgrade">
                <div class="stat-upgrade-info">
                    <div class="stat-upgrade-name">Проклятие удачи</div>
                    <div class="stat-upgrade-value">Текущее: MAX (нельзя увеличить)</div>
                </div>
                <button class="stat-upgrade-btn" disabled>MAX</button>
            </div>
            <div style="margin-top: 8px; padding: 12px; background: rgba(255, 102, 102, 0.06); border-radius: 10px; border: 1px solid rgba(255, 102, 102, 0.18);">
                <div style="font-weight: bold; color: #ff6666; margin-bottom: 6px;">Дебафы Безклассового</div>
                <div style="font-size: 0.9em; color: rgba(255,255,255,0.75); line-height: 1.5;">
                    - Урон ниже<br>
                    - Получаемый урон выше<br>
                    - Меньше Колл/лут (проклятие)<br>
                    - Навык «Мастерская оценка» доступен из-за проклятия
                </div>
            </div>
        ` : `
            <div class="stat-upgrade">
                <div class="stat-upgrade-info">
                    <div class="stat-upgrade-name">Удача</div>
                    <div class="stat-upgrade-value">Текущее: ${gameState.player.luck || 0}</div>
                </div>
                <button class="stat-upgrade-btn" onclick="upgradeStat('luck')" ${gameState.player.statPoints < 1 ? 'disabled' : ''}>
                    +1 (1 очко)
                </button>
            </div>
        `}
        <div style="margin-top: 20px; padding: 15px; background: rgba(0, 191, 255, 0.1); border-radius: 10px;">
            <div style="font-weight: bold; color: var(--sao-green); margin-bottom: 5px;">Доступно очков: ${gameState.player.statPoints || 0}</div>
            <div style="font-size: 0.9em; color: var(--sao-text-dim);">Очки характеристик получаются при повышении уровня</div>
        </div>
    `;
    
    modal.classList.remove('hidden');
}

// Прокачка характеристики
function upgradeStat(stat) {
    const costs = {
        attack: 1,
        defense: 1,
        maxHP: 1,
        critChance: 2,
        luck: 1
    };
    
    const cost = costs[stat] || 1;
    
    if (gameState.player.statPoints >= cost) {
        if (stat === 'luck' && gameState.player.class === 'bezklass') return;
        gameState.player.statPoints -= cost;
        
        if (stat === 'attack') {
            gameState.player.attack += 1;
        } else if (stat === 'defense') {
            gameState.player.defense += 1;
        } else if (stat === 'maxHP') {
            gameState.player.maxHP += 10;
            gameState.player.hp += 10;
        } else if (stat === 'critChance') {
            gameState.player.critChance += 1;
        } else if (stat === 'luck') {
            gameState.player.luck = (gameState.player.luck || 0) + 1;
        }
        
        addLog(`Характеристика ${stat} повышена!`);
        openStatsModal(); // Обновить окно
        updateUI();
        saveGame();
    }
}

// Закрыть модальное окно характеристик
document.getElementById('statsClose')?.addEventListener('click', () => {
    document.getElementById('statsModal').classList.add('hidden');
});

// Переключение автобоя
function toggleAutoFight() {
    if (gameState.currentLocation !== 'dungeon') {
        enterDungeon();
        return;
    }
    
    gameState.autoFight = !gameState.autoFight;
    const btn = document.getElementById('toggleAutoFight');
    
    if (gameState.autoFight) {
        btn.textContent = '⏸️ Автобой: ВКЛ';
        btn.classList.add('active');
        startAutoFight();
    } else {
        btn.textContent = '▶️ Автобой: ВЫКЛ';
        btn.classList.remove('active');
        stopAutoFight();
    }
    saveGame();
}

// Запуск автобоя
function startAutoFight() {
    if (gameState.fightInterval) return;
    
    gameState.fightInterval = setInterval(() => {
        if (gameState.enemy) {
            performCombat();
        } else {
            generateEnemy();
        }
    }, 2000);
}

// Остановка автобоя
function stopAutoFight() {
    if (gameState.fightInterval) {
        clearInterval(gameState.fightInterval);
        gameState.fightInterval = null;
    }
}

// Сбежать из боя
function fleeCombat() {
    if (gameState.currentLocation !== 'dungeon') return;
    stopAutoFight();
    const hadEnemy = !!gameState.enemy;
    gameState.enemy = null;
    if (hadEnemy) addLog('🏃 Сбежали от боя.');
    updateUI();
    renderDungeonFloors();
}

// Вернуться в город из подземелья
function returnToCityFromDungeon() {
    if (gameState.currentLocation !== 'dungeon') return;
    stopAutoFight();

    const hadEnemy = !!gameState.enemy;
    // Останавливаем отдых, если он был активен (хотя в подземелье отдых не должен быть активен)
    if (gameState.restState && gameState.restState.isResting) {
        stopResting();
    }
    gameState.currentLocation = 'city';
    gameState.enemy = null;

    if (hadEnemy) {
        addLog('🏙 Вы покинули подземелье и вернулись в город.');
    } else {
        addLog('🏙 Вы вернулись в город из подземелья.');
    }

    const cityView = document.getElementById('cityView');
    const combatView = document.getElementById('combatView');
    if (cityView) cityView.classList.remove('hidden');
    if (combatView) combatView.classList.add('hidden');

    renderCityMap();
    renderLocationList();
    updateUI();
    saveGame();
}

// Ручной бой
function manualFight() {
    if (gameState.currentLocation !== 'dungeon') {
        enterDungeon();
        return;
    }
    
    if (gameState.enemy && gameState.enemy.hp > 0) {
        performCombat();
    } else {
        generateEnemy();
    }
}

// Открыть выбор зелий в бою
function openCombatPotionSelect() {
    if (gameState.currentLocation !== 'dungeon') {
        addLog('❌ Можно использовать только в бою!');
        return;
    }
    
    const potions = gameState.player.inventory.filter((item, index) => item && item.type === 'potion');
    if (potions.length === 0) {
        addLog('❌ У вас нет зелий в инвентаре!');
        return;
    }
    
    const modal = document.getElementById('locationModal');
    const content = document.getElementById('modalContent');
    if (!modal || !content) return;
    
    content.innerHTML = `
        <h2>🧪 Выберите зелье</h2>
        <div class="modal-section">
            <h3>Доступные зелья</h3>
            ${potions.map((item, idx) => {
                const inventoryIndex = gameState.player.inventory.findIndex(i => i === item);
                const count = item.count || 1;
                const heal = (item.hpRestore || 0) + (item.hpRestorePercent ? Math.floor(gameState.player.maxHP * item.hpRestorePercent / 100) : 0);
                return `
                    <div class="shop-item-modal">
                        <div class="shop-item-info">
                            <div class="shop-item-name">${item.icon} ${item.name}${count > 1 ? ` x${count}` : ''}</div>
                            ${heal > 0 ? `<div>Восстанавливает ${heal} HP</div>` : ''}
                            ${item.xpBonus ? `<div>+${item.xpBonus} опыта</div>` : ''}
                            ${item.attackBuff ? `<div>+${item.attackBuff} к атаке (${item.attackBuffTurns || 3} хода)</div>` : ''}
                            ${item.defenseBuff ? `<div>+${item.defenseBuff} к защите (${item.defenseBuffTurns || 3} хода)</div>` : ''}
                            ${item.critBuff ? `<div>+${item.critBuff}% к критическому удару (${item.critBuffTurns || 3} хода)</div>` : ''}
                            ${item.curePoison ? `<div>Снимает отравление</div>` : ''}
                        </div>
                        <button class="sao-btn sao-btn-action" onclick="usePotionInCombat(${inventoryIndex}); closeLocationModal();">
                            Использовать
                        </button>
                    </div>
                `;
            }).join('')}
        </div>
        <div style="margin-top: 12px;">
            <button class="sao-btn sao-btn-secondary" onclick="closeLocationModal()" style="width: 100%;">Отмена</button>
        </div>
    `;
    
    modal.classList.remove('hidden');
}

// Использовать зелье в бою
function usePotionInCombat(index) {
    if (gameState.currentLocation !== 'dungeon') {
        addLog('❌ Можно использовать только в бою!');
        return;
    }
    
    const item = gameState.player.inventory[index];
    if (!item || item.type !== 'potion') {
        addLog('❌ Это не зелье!');
        return;
    }
    
    useInventoryItem(index);
    updateUI();
    updateEnemyDisplay();
    saveGame();
}

// Выполнение боя
function performCombat() {
    if (!gameState.enemy) return;
    
    // Расчет урона игрока с учетом экипировки
    let totalAttack = gameState.player.attack;
    let totalDefense = gameState.player.defense;
    let critChance = gameState.player.critChance || 0;
    const guildBuffs = getGuildBuffs();
    
    if (gameState.player.equipment.weapon) {
        totalAttack += gameState.player.equipment.weapon.attack || 0;
    }
    if (gameState.player.equipment.armor) {
        totalDefense += gameState.player.equipment.armor.defense || 0;
    }
    const accEq = gameState.player.equipment.accessories || {};
    Object.values(accEq).forEach(it => { if (it) { totalAttack += it.attack || 0; totalDefense += it.defense || 0; } });

    const cb = gameState.player.combatBuffs || {};
    if (cb.turnsLeft > 0) {
        totalAttack += cb.attack || 0;
        totalDefense += cb.defense || 0;
        critChance += cb.crit || 0;
        cb.turnsLeft--;
        if (cb.turnsLeft <= 0) {
            cb.attack = 0;
            cb.defense = 0;
            cb.crit = 0;
        }
    }

    // Гильдейские бафы
    totalAttack = Math.floor(totalAttack * guildBuffs.attackMul);
    totalDefense = Math.floor(totalDefense * guildBuffs.defenseMul);
    
    // Дебафы Безклассового (Проклятие удачи)
    if (gameState.player.class === 'bezklass') {
        totalAttack = Math.floor(totalAttack * 0.75);   // -25% урона
        totalDefense = Math.floor(totalDefense * 0.75); // -25% защиты
    }

    // Урон игрока
    let playerDamage = Math.max(1, totalAttack - gameState.enemy.defense);
    const isCrit = Math.random() * 100 < critChance;
    if (isCrit) {
        playerDamage = Math.floor(playerDamage * 2);
        addLog(`⚔️ ${gameState.player.name} критический удар: ${playerDamage} урона!`);
    } else {
        addLog(`⚔️ ${gameState.player.name} наносит ${playerDamage} урона!`);
    }
    if (typeof sfx !== 'undefined' && sfx.hit) sfx.hit();
    gameState.enemy.hp = Math.max(0, gameState.enemy.hp - playerDamage);
    
    // Проверка полосок HP босса
    if (gameState.enemy.hpBars > 1) {
        const hpPerBar = gameState.enemy.maxHP / gameState.enemy.hpBars;
        const newCurrentBar = Math.max(1, Math.ceil(gameState.enemy.hp / hpPerBar));
        if (newCurrentBar < gameState.enemy.currentHPBar) {
            gameState.enemy.currentHPBar = newCurrentBar;
            addLog(`💀 ${gameState.enemy.name} потерял полоску HP! Осталось ${gameState.enemy.currentHPBar}/${gameState.enemy.hpBars}!`);
        }
    }

    // Если враг мёртв — сразу начисляем награду и выходим
    if (gameState.enemy.hp <= 0) {
        enemyDefeated();
        return;
    }

    // Если враг жив, он атакует
    if (gameState.enemy.hp > 0) {
        let enemyDamage = Math.max(1, gameState.enemy.attack - totalDefense);
        if (gameState.player.class === 'bezklass') {
            enemyDamage = Math.floor(enemyDamage * 1.25); // +25% получаемого урона
        }
        
        // Механики босса
        if (gameState.enemy.type === 'boss') {
            const phase = gameState.enemy.hpBars - gameState.enemy.currentHPBar + 1;
            enemyDamage = Math.floor(enemyDamage * (1 + phase * 0.2)); // Урон увеличивается с каждой фазой
            if (Math.random() < 0.3) {
                enemyDamage = Math.floor(enemyDamage * 1.5);
                addLog(`💀 ${gameState.enemy.name} использует мощную атаку!`);
            }
        }
        
        gameState.player.hp = Math.max(0, gameState.player.hp - enemyDamage);
        addLog(`💥 ${gameState.enemy.name} наносит ${enemyDamage} урона!`);
        if (typeof sfx !== 'undefined' && sfx.enemyHit) sfx.enemyHit();
        if (gameState.player.hp <= 0) {
            playerDefeated();
            return;
        }
    }
    
    updateUI();
    updateEnemyDisplay();
}

// Враг побежден
function enemyDefeated() {
    if (!gameState.enemy) return;

    const baseGold = gameState.enemy.goldReward || 0;
    const baseXp = gameState.enemy.xpReward || 0;

    const guildBuffs = getGuildBuffs();
    let goldGain = Math.floor(baseGold * guildBuffs.goldMul);
    let xpGain = Math.floor(baseXp * guildBuffs.expMul);
    if (gameState.player.class === 'bezklass') {
        goldGain = Math.floor(goldGain * 0.85);
        xpGain = Math.floor(xpGain * 0.9);
    }
    gameState.player.gold += goldGain;
    gameState.player.xp += xpGain;

    addLog(`🎉 ${gameState.enemy.name} побежден!`);
    addLog(`💰 Награда: +${formatCurrency(goldGain)} Колл и +${xpGain} опыта.`);
    addLog(`📊 Всего: Колл ${formatCurrency(gameState.player.gold)}, опыт ${gameState.player.xp}/${gameState.player.xpNeeded}.`);

    // Обновить энциклопедию
    if (gameState.player.mobEncyclopedia[gameState.enemy.key]) {
        gameState.player.mobEncyclopedia[gameState.enemy.key].kills++;
    }

    // Обновить квесты "убей X мобов"
    if (gameState.enemy.key) {
        updateKillQuests(gameState.enemy.key);
    }
    
    // Выпадение лута
    if (gameState.enemy.loot && gameState.enemy.loot.length > 0) {
        gameState.enemy.loot.forEach(lootItem => {
            const effectiveChance = clamp(lootItem.chance * getLuckBonusFactor(), 0, 95);
            if (Math.random() * 100 < effectiveChance) {
                const item = generateLootItem(lootItem.item, lootItem.rarity);
                if (addItemToInventory(item)) {
                    addLog(`✨ Получен предмет: ${item.name} [${itemRarity[item.rarity].name}]`);
                    tryAppraiseItem(item);
                } else {
                    addLog(`❌ Инвентарь полон! Предмет ${item.name} потерян.`);
                }
            }
        });
    }
    
    checkLevelUp();
    
    // Генерация нового врага
    const currentFloor = dungeonFloors.find(f => f.id === gameState.currentDungeonFloor);
    if (currentFloor) {
        generateEnemyForFloor(currentFloor);
        maybeTriggerDungeonNpc(currentFloor);
    } else {
        generateEnemy();
    }
    
    updateUI();
    renderInventory();
    saveGame();
}

function updateKillQuests(mobKey) {
    if (!gameState.quests?.active?.length) return;
    let changed = false;
    gameState.quests.active.forEach(q => {
        if (q.type === 'kill' && q.targetMobKey === mobKey && q.status === 'active' && q.required) {
            q.current = (q.current || 0) + 1;
            changed = true;
            if (q.current >= q.required) completeQuest(q.id);
            else addLog(`📜 Прогресс задания "${q.title}": ${q.current}/${q.required}`);
        }
    });
    if (changed) { saveGame(); renderQuests('active'); }
}

function updateFishQuests(fish) {
    if (!gameState.quests?.active?.length || !fish) return;
    let changed = false;
    gameState.quests.active.forEach(q => {
        if (q.status !== 'active' || !q.required) return;
        if (q.type === 'fish') {
            q.current = (q.current || 0) + 1;
            changed = true;
            if (q.current >= q.required) completeQuest(q.id);
            else addLog(`📜 Прогресс задания "${q.title}": ${q.current}/${q.required}`);
        } else if (q.type === 'fish_rarity' && q.fishRarityMin) {
            const ri = RARITY_ORDER.indexOf(fish.rarity);
            const minRi = RARITY_ORDER.indexOf(q.fishRarityMin);
            if (ri >= 0 && minRi >= 0 && ri >= minRi) {
                q.current = (q.current || 0) + 1;
                changed = true;
                if (q.current >= q.required) completeQuest(q.id);
                else addLog(`📜 Прогресс задания "${q.title}": ${q.current}/${q.required}`);
            }
        }
    });
    if (changed) { saveGame(); renderQuests('active'); }
}

// Генерация предмета лута
function generateLootItem(itemKey, rarity) {
    const itemTemplates = {
        'rusty_sword': { name: 'Ржавый меч', icon: '⚔️', type: 'weapon', attack: 5, category: 'trash' },
        'goblin_ear': { name: 'Ухо гоблина', icon: '👂', type: 'material', category: 'trash' },
        'bone': { name: 'Кость', icon: '🦴', type: 'material', category: 'trash' },
        'skeleton_sword': { name: 'Меч скелета', icon: '⚔️', type: 'weapon', attack: 8, category: 'trash' },
        'goblin_sword': { name: 'Меч гоблина', icon: '⚔️', type: 'weapon', attack: 10, category: 'trash' },
        'orc_axe': { name: 'Топор орка', icon: '🪓', type: 'weapon', attack: 12, category: 'trash' },
        'dark_elf_bow': { name: 'Лук темного эльфа', icon: '🏹', type: 'weapon', attack: 15 },
        'shadow_blade': { name: 'Теневой клинок', icon: '🗡️', type: 'weapon', attack: 25 },
        'flame_blade': { name: 'Пламенный клинок', icon: '🔥', type: 'weapon', attack: 30 },
        'frost_staff': { name: 'Ледяной посох', icon: '❄️', type: 'weapon', attack: 28 },
        'cursed_sword': { name: 'Проклятый меч', icon: '⚔️', type: 'weapon', attack: 35 },
        'boss_crown': { name: 'Корона повелителя', icon: '👑', type: 'accessory', attack: 20, defense: 15, category: 'trophy' },
        'boss_sword': { name: 'Клинок повелителя', icon: '⚔️', type: 'weapon', attack: 50, category: 'trophy' },
        'boss_armor': { name: 'Доспех повелителя', icon: '🛡️', type: 'armor', defense: 30, category: 'trophy' },
        'boss_accessory': { name: 'Аксессуар повелителя', icon: '💍', type: 'accessory', attack: 15, defense: 10, category: 'trophy' },
        'divine_essence': { name: 'Божественная сущность', icon: '✨', type: 'material', category: 'craft' },
        'dragon_armor': { name: 'Драконья броня', icon: '🛡️', type: 'armor', defense: 25 },
        'dark_armor': { name: 'Темная броня', icon: '🛡️', type: 'armor', defense: 20 },
        'cloak_of_shadows': { name: 'Плащ теней', icon: '🧥', type: 'armor', defense: 15 },
        'necromancer_robe': { name: 'Мантия некроманта', icon: '🧥', type: 'armor', defense: 12 }
    };
    
    const template = itemTemplates[itemKey] || { name: 'Предмет', icon: '📦', type: 'material' };
    const finalRarity = maybeUpgradeRarity(rarity);
    const rarityData = itemRarity[finalRarity] || itemRarity.common;

    const item = {
        id: Date.now() + Math.random(),
        name: template.name,
        icon: template.icon,
        type: template.type,
        rarity: finalRarity,
        category: template.category || null, // Сохраняем категорию из шаблона
        attack: template.attack ? Math.floor(template.attack * rarityData.multiplier) : 0,
        defense: template.defense ? Math.floor(template.defense * rarityData.multiplier) : 0,
        value: Math.floor(100 * rarityData.multiplier)
    };

    // Скрытые свойства: для экипировки уникальный/легендарный/мифический/божественный
    if (['weapon', 'armor', 'accessory'].includes(item.type) && isHighRarity(item.rarity)) {
        const req = getBlacksmithRequiredLevelForRarity(item.rarity);
        const tpl = getHiddenPropertyTemplateForItem(itemKey);
        item.hidden = {
            discovered: false,
            requiredBlacksmithLevel: req,
            short: tpl.short,
            full: tpl.full
        };
    }

    return item;
}

function getSkill(key) {
    return gameState.player.skills?.[key];
}

function gainAppraisalXP(amount) {
    if (gameState.player.class !== 'bezklass') return;
    const s = getSkill('masterAppraisal');
    if (!s) return;
    s.xp = (s.xp ?? 0) + amount;
    while (s.xpNeeded && s.xp >= s.xpNeeded && s.level < s.maxLevel) {
        s.xp -= s.xpNeeded;
        s.level += 1;
        // экспоненциально сложно
        s.xpNeeded = Math.floor((s.xpNeeded || 5000) * 1.6);
        addLog(`⭐ Навык "${s.name}" повышен! Теперь LV.${s.level}`);
    }
}

function tryAppraiseItem(item) {
    if (gameState.player.class !== 'bezklass') return;
    if (!item?.hidden || item.hidden.discovered) return;

    const s = getSkill('masterAppraisal');
    if (!s) return;

    // очень медленно качается: 10 xp за попытку
    gainAppraisalXP(10);

    // шанс самораскрытия растёт от уровня навыка и удачи, но остаётся небольшим
    const luck = gameState.player.luck || 0;
    const chance = clamp(s.level * 1.2 + luck * 0.4, 1, 35); // %
    if (Math.random() * 100 < chance) {
        item.hidden.discovered = true;
        addLog(`★★★★★ ${gameState.player.name} понял скрытое свойство предмета: ${item.name}`);
        addLog(`📜 ${item.hidden.full}`);
    }
}

// Игрок побежден
function playerDefeated() {
    addLog(`☠️ ${gameState.player.name} погиб. Перманентная смерть: персонаж удалён.`);
    try {
        localStorage.removeItem('saoRPG_save');
    } catch (e) {
        // ignore
    }
    showOutro();
}

// Генерация врага (для обратной совместимости)
function generateEnemy() {
    if (gameState.currentLocation === 'dungeon' && gameState.currentDungeonFloor) {
        const currentFloor = dungeonFloors.find(f => f.id === gameState.currentDungeonFloor);
        if (currentFloor) {
            generateEnemyForFloor(currentFloor);
            maybeTriggerDungeonNpc(currentFloor);
            return;
        }
    }
    
    const monsterIndex = Math.min(
        Math.floor(gameState.player.level / 5),
        monsters.length - 1
    );
    const baseMonster = monsters[monsterIndex];
    const levelMultiplier = 1 + (gameState.player.level - 1) * 0.3;
    
    gameState.enemy = {
        key: baseMonster.key,
        name: baseMonster.name,
        icon: baseMonster.icon,
        type: 'normal',
        level: gameState.player.level,
        hp: Math.floor(baseMonster.baseHP * levelMultiplier),
        maxHP: Math.floor(baseMonster.baseHP * levelMultiplier),
        hpBars: 1,
        currentHPBar: 1,
        attack: Math.floor(baseMonster.baseAttack * levelMultiplier),
        defense: Math.floor(baseMonster.baseDefense * levelMultiplier),
        goldReward: Math.floor(baseMonster.goldReward * levelMultiplier),
        xpReward: Math.floor(baseMonster.xpReward * levelMultiplier),
        loot: []
    };
    
    updateEnemyDisplay();
}

// Проверка повышения уровня
function checkLevelUp() {
    while (gameState.player.xp >= gameState.player.xpNeeded) {
        gameState.player.xp -= gameState.player.xpNeeded;
        gameState.player.level++;
        gameState.player.xpNeeded = Math.floor(100 * Math.pow(1.5, gameState.player.level - 1));
        
        // Увеличение статов
        gameState.player.maxHP += 20;
        gameState.player.hp = gameState.player.maxHP;
        gameState.player.attack += 3;
        gameState.player.defense += 2;
        gameState.player.statPoints += 5; // Очки характеристик для ручной прокачки
        
        addLog(`🌟 Уровень повышен! Теперь уровень ${gameState.player.level}! Получено 5 очков характеристик!`);
    }
}

// Добавление записи в лог
function addLog(message) {
    const log = document.getElementById('combatLog');
    if (!log) return;
    
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.textContent = message;
    log.insertBefore(entry, log.firstChild);
    
    while (log.children.length > 50) {
        log.removeChild(log.lastChild);
    }
}

// Закрыть модальное окно
function closeModal() {
    document.getElementById('locationModal').classList.add('hidden');
}

function closeLocationModal() {
    closeModal();
}

// Сохранение игры
function saveGame() {
    try {
        localStorage.setItem('saoRPG_save', JSON.stringify(gameState));
    } catch (e) {
        console.error('Ошибка сохранения:', e);
    }
}

// Загрузка игры
function loadGame() {
    try {
        const save = localStorage.getItem('saoRPG_save');
        if (save) {
            const loaded = JSON.parse(save);
            Object.assign(gameState, loaded);
            // миграция/нормализация для старых сейвов
            normalizeGameState();
            
            // Восстановление автобоя
            if (gameState.autoFight && gameState.characterCreated) {
                setTimeout(() => {
                    if (gameState.currentLocation === 'dungeon') {
                        document.getElementById('toggleAutoFight').click();
                    }
                }, 100);
            }
        }
    } catch (e) {
        console.error('Ошибка загрузки:', e);
    }
}

// Запуск игры при загрузке страницы
window.addEventListener('DOMContentLoaded', initGame);
