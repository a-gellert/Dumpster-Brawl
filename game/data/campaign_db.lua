-- game/data/campaign_db.lua
-- 6 отрезков по 5 боёв. Числа — стартовая кривая сложности.
return {
	fights_per_segment = 5,
	segments = {
		{ name = "Park",     arena = "park",    fighter = "office",   hp = 80,  damage = 0.8, ai = 0.45, opponent = "Office Worker", reward = 20 },
		{ name = "Office",   arena = "office",  fighter = "babushka", hp = 90,  damage = 0.9, ai = 0.40, opponent = "Babushka",      reward = 25 },
		{ name = "Yard",     arena = "yard",    fighter = "nerd",     hp = 100, damage = 1.0, ai = 0.35, opponent = "Nerd",          reward = 30 },
		{ name = "Kitchen",  arena = "kitchen", fighter = "dacha",    hp = 110, damage = 1.1, ai = 0.30, opponent = "Dacha Man",     reward = 35 },
		{ name = "Beach",    arena = "beach",   fighter = "courier",  hp = 120, damage = 1.2, ai = 0.25, opponent = "Courier",       reward = 40 },
		{ name = "Bus Stop", arena = "busstop", fighter = "security", hp = 130, damage = 1.3, ai = 0.20, opponent = "Security",      reward = 50 },
	},
}
