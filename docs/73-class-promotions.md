# 73 — Class promotions (task #60)

Data: `src/data/promotions.json` (paths, halls, trial foes). Engine: `promotionStatus`, `startPromotionTrial`, `promote`, `pathsFor` in `world.js`; bonuses in `toUnit`.

- Gate: level 15, a class hall in the right town, a no-flee trial fight (party level + 1), then a fee of 100 gold x level. Once only, no re-promotion.
- Halls: Hearthmoor (warrior, paladin), Briarwick (rogue, bard), Oakenford (mage, spellblade), Dawnwatch (cleric, monk), Reedhaven (ranger, druid).
- Each path grants a signature passive (`promo_<path>`, class `promo`, added to the character's skills) plus flat stat changes (HP/MP %, STR, DEX, armor).
- The 20 signature skills are mapped onto passive keys the engine already supports. They approximate doc 19, they do not reproduce it exactly: e.g. Bastion = +5% damage reduction and +10% block; Rage = +8% crit and +15% round-1 damage; Primal Form is a tougher thorny body, not a shapechange.
- Not built: skill modifications (Guard aura, Death Mark target mark, Reshape free, ...), growth-rate changes, visual variants.
