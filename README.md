# ox_inventory

A slot-based inventory for FiveM, with an interface rebuilt in [HeroUI](https://heroui.com) and a mode that needs no framework.

This is a modified version of [overextended/ox_inventory](https://github.com/overextended/ox_inventory) 2.48.3. It isn't affiliated with or supported by Overextended, so please report problems with this version here and not to them.

## What's different

- **New interface.** Every screen is rebuilt with HeroUI, Tailwind CSS and Font Awesome icons. All icons and fonts are bundled.
- **Shared theme.** Light or dark mode, accent colour, rounding, blur and animation speed come from the theme the player saved in [ddoma4/ox_lib](https://github.com/ddoma4/ox_lib). A button in the inventory opens the ox_lib appearance window.
- **Standalone mode.** Runs without a framework and saves each player's items by their Rockstar licence.
- **Action text.** Players nearby see a short text above someone who has an inventory open, such as "Looks through a trunk". It never says whose inventory it is or what is in it.
- **Give list.** When several players are nearby, you pick who gets the item from a list at the bottom of the screen.

Shops, stashes, crafting, weapons, item metadata and the exports come from the original, so its [documentation](https://overextended.dev/docs/ox_inventory) still applies.

## Requirements

- FXServer build 6116 or newer, with OneSync
- [oxmysql](https://github.com/overextended/oxmysql) and a MySQL or MariaDB database
- [ddoma4/ox_lib](https://github.com/ddoma4/ox_lib). The original ox_lib has no appearance window or action text.

## Installation

1. Download the zip from the [latest release](https://github.com/ddoma4/ox_inventory/releases/latest). It's ready to use, with nothing to build.
2. Unzip it into your server's `resources` folder.
3. Add the lines below to `server.cfg`.

The resource folder must be named `ox_inventory`.

```cfg
ensure oxmysql
ensure ox_lib

setr inventory:framework "standalone"
ensure ox_inventory
```

With a framework, start it before ox_inventory and use its name instead of `standalone`: `esx`, `ox`, `qbx` or `nd`. Without this line, `esx` is used.

## Standalone mode

The `ox_inventory_players` table is created on the first start. Because there is no framework:

- Money is an ordinary item, and new players start with nothing.
- Anything limited to a job or group, such as police stashes and evidence, stays locked.
- Trunks and gloveboxes work, but their contents aren't saved.
- Weapon licences aren't checked, and food and drink don't fill any hunger or thirst.

To give yourself an item as an admin, use `/giveitem 1 water 5`, where `1` is your player ID. **F2** opens the inventory by default.

## Settings

Put these above `ensure ox_inventory`. The original's other settings also work.

| Setting | Default | What it does |
| --- | --- | --- |
| `setr inventory:framework "standalone"` | `esx` | Where players and groups come from |
| `setr inventory:actiontext false` | `true` | Shows the action text above players |
| `setr inventory:giveplayerlist true` | `false` | Asks who to give an item to when several players are nearby |
| `setr inventory:target true` | `false` | Uses ox_target for shops, stashes and crafting benches |

The action text is translated into English and Hungarian. Other languages show it in English.

## Building from source

The built interface isn't stored in this repository. You need [Bun](https://bun.sh) to build it:

```sh
git clone https://github.com/ddoma4/ox_inventory.git
cd ox_inventory/web
bun install
bun run build
```

The Lua code needs no building. `bun start` opens the interface in a browser with sample data. `bun run format` formats the code.

## Licence

[GPL-3.0](./LICENSE), like the original. Copyright of the original work belongs to Overextended and its contributors; see [NOTICE.md](./NOTICE.md).
