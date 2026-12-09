-- game/data/fighters_db.lua
-- Косметические профили бойцов. В PvP статы равны, отличается только вид.
-- sleeve: long (sleeve to the wrist), short (bare forearm), none (bare arm).
return {
	office = {
		sleeve = "long",
		name = "Office Worker",
		body = { 0.95, 0.64, 0.24 },
		head = { 1.00, 0.84, 0.66 },
		scale = 1.00,
	},
	babushka = {
		sleeve = "long",
		name = "Babushka",
		body = { 0.66, 0.28, 0.36 },
		head = { 1.00, 0.82, 0.72 },
		scale = 0.92,
	},
	nerd = {
		sleeve = "long",
		name = "Nerd",
		body = { 0.24, 0.58, 0.36 },
		head = { 0.82, 0.95, 0.80 },
		scale = 0.96,
	},
	dacha = {
		sleeve = "none",
		name = "Dacha Man",
		body = { 0.45, 0.54, 0.22 },
		head = { 0.98, 0.82, 0.62 },
		scale = 1.08,
	},
	courier = {
		sleeve = "short",
		name = "Courier",
		body = { 0.20, 0.55, 0.88 },
		head = { 0.90, 0.90, 0.96 },
		scale = 0.95,
	},
	security = {
		sleeve = "long",
		name = "Security",
		body = { 0.20, 0.26, 0.46 },
		head = { 0.86, 0.84, 0.90 },
		scale = 1.05,
	},
	trainer = {
		sleeve = "long",
		name = "Trainer",
		body = { 0.84, 0.30, 0.24 },
		head = { 0.98, 0.78, 0.64 },
		scale = 1.10,
	},
	uncle = {
		sleeve = "short",
		name = "Uncle",
		body = { 0.42, 0.38, 0.34 },
		head = { 0.92, 0.80, 0.68 },
		scale = 1.02,
	},
}
