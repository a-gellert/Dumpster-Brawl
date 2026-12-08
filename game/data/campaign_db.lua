-- game/data/campaign_db.lua
-- 6 отрезков по 5 боёв. Числа — стартовая кривая сложности.
return {
	fights_per_segment = 5,
	segments = {
		{ name = "Park",      hp = 80,  damage = 0.8, ai = 0.45, opponent = "Office Worker", reward = 20 },
		{ name = "Office",    hp = 90,  damage = 0.9, ai = 0.40, opponent = "Babushka",      reward = 25 },
		{ name = "Yard",      hp = 100, damage = 1.0, ai = 0.35, opponent = "Nerd",          reward = 30 },
		{ name = "Kitchen",   hp = 110, damage = 1.1, ai = 0.30, opponent = "Dacha Man",     reward = 35 },
		{ name = "Beach",     hp = 120, damage = 1.2, ai = 0.25, opponent = "Courier",       reward = 40 },
		{ name = "Bus Stop",  hp = 130, damage = 1.3, ai = 0.20, opponent = "Security",      reward = 50 },
	},
}
