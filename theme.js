(async function essential() {
	const root = document.documentElement;
	root.classList.toggle("pg-dark", localStorage.getItem("pg-dark") === "1");

	// Three choices each in the settings pop-up. The middle one is the normal look, the others are the same step away.
	const SETTINGS = [
		{ key: "pg-size", label: "Content size", choices: { Small: 0.85, Normal: 1, Large: 1.15 } },
		{ key: "pg-font", label: "Font size", choices: { Small: 0.85, Normal: 1, Large: 1.15 } },
		{ key: "pg-glass", label: "Glass", choices: { Solid: 0.75, Normal: 0.5, Clear: 0.25 } }, // how much of its own color it keeps
	];
	const chosen = (key) => {
		const saved = localStorage.getItem(key);
		return Object.hasOwn(SETTINGS.find((option) => option.key === key).choices, saved) ? saved : "Normal";
	};
	const setting = (key) => SETTINGS.find((option) => option.key === key).choices[chosen(key)];
	const applySettings = () => {
		root.style.setProperty("--pg-size", setting("pg-size"));
		root.style.setProperty("--pg-font", setting("pg-font"));
		root.style.setProperty("--pg-solid", setting("pg-glass"));
		root.dataset.pgGlass = chosen("pg-glass"); // user.css softens what is behind the glass to match
	};
	applySettings();

	// Color sets: a background with sidebars and highlights that suit it.
	// `fill` is the button color where it differs from the accent. The blue sets are Catppuccin Mocha and Latte.
	const PALETTES = [
		{ name: "Black", dark: true, main: "#1c1a18", side: "#2b2724", accent: "#ea8570", fill: "#c24a35", text: "#ece5db", subtext: "#aca398" },
		{ name: "Dark blue", dark: true, main: "#1e1e2e", side: "#313244", accent: "#cba6f7", text: "#cdd6f4", subtext: "#a6adc8" },
		{ name: "Green", dark: true, main: "#18201b", side: "#27322b", accent: "#e0b566", text: "#e3ebe2", subtext: "#a3b3a5" },
		{ name: "Paper", dark: false, main: "#e6dfd4", side: "#efe9df", accent: "#9a3220", fill: "#b5402b", text: "#2a2622", subtext: "#5a534a" },
		{ name: "Light blue", dark: false, main: "#eff1f5", side: "#e6e9ef", accent: "#8839ef", text: "#4c4f69", subtext: "#5c5f77" },
		{ name: "Rose", dark: false, main: "#ecdfdf", side: "#f6ecec", accent: "#9c3a5c", text: "#33262a", subtext: "#66545a" },
	];
	const channels = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
	const toHex = (values) => `#${values.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
	const mix = (color, other, share) => toHex(channels(color).map((v, i) => v + (channels(other)[i] - v) * share));
	const contrast = (a, b) => {
		const [low, high] = [a, b]
			.map((color) => {
				const [red, green, blue] = channels(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
				return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
			})
			.sort((x, y) => x - y);
		return (high + 0.05) / (low + 0.05);
	};
	// Moves a color towards another one until it is readable.
	const nudge = (color, towards, readable) => {
		let result = color;
		for (let share = 0.05; share <= 1 && !readable(result); share += 0.05) result = mix(color, towards, share);
		return result;
	};

	// One choice for light and one for dark, so the light/dark button switches between them: { name, main, side, accent }.
	const colorChoice = (() => {
		try {
			return JSON.parse(localStorage.getItem("pg-colors")) ?? {};
		} catch {
			return {};
		}
	})();
	const mode = () => (root.classList.contains("pg-dark") ? "dark" : "light");
	const currentPalette = () => {
		const sets = PALETTES.filter(({ dark }) => dark === (mode() === "dark"));
		return sets.find(({ name }) => name === colorChoice[mode()]?.name) ?? sets[0];
	};
	let colorVars = [];
	function applyColors() {
		for (const name of colorVars) root.style.removeProperty(name);
		colorVars = [];
		const palette = currentPalette();
		const { main: pickedMain, side: pickedSide, accent: pickedAccent } = colorChoice[mode()] ?? {};
		// Black and Paper are the colors in color.ini and user.css.
		if (!pickedMain && !pickedSide && !pickedAccent && ["Black", "Paper"].includes(palette.name)) return;

		const { dark, text, subtext } = palette;
		const main = nudge(pickedMain ?? palette.main, dark ? "#000000" : "#ffffff", (color) => contrast(text, color) >= 7 && contrast(subtext, color) >= 4.5);
		const side = nudge(pickedSide ?? palette.side, main, (color) => contrast(text, color) >= 6 && contrast(subtext, color) >= 4.5);
		const accent = pickedAccent ?? palette.accent;
		const fill = pickedAccent ?? palette.fill ?? accent;
		const onFill = contrast("#ffffff", fill) >= 4.5 ? "#ffffff" : "#16151a";
		const bright = nudge(accent, dark ? "#ffffff" : "#000000", (color) => contrast(color, side) >= 4.5 && contrast(color, main) >= 4.5);
		const set = (name, value) => {
			root.style.setProperty(name, value);
			colorVars.push(name);
		};
		const spice = {
			text, subtext, main, "selected-row": subtext, "main-elevated": side, player: side, card: side,
			sidebar: mix(main, "#000000", dark ? 0.25 : 0.05), shadow: dark ? "#000000" : text,
			highlight: mix(main, text, 0.05), "highlight-elevated": mix(main, text, 0.1), "tab-active": mix(main, text, 0.14),
			"button-disabled": mix(main, text, 0.22), misc: mix(main, text, 0.55),
			button: fill, notification: fill, "button-active": bright,
		};
		for (const [name, value] of Object.entries(spice)) {
			set(`--spice-${name}`, value);
			set(`--spice-rgb-${name}`, channels(value).join());
		}
		// The glass lets the background through, so it starts stronger to end up as the chosen color.
		const opacity = setting("pg-glass");
		const glass = toHex(channels(side).map((v, i) => (v - channels(main)[i] * (1 - opacity)) / opacity));
		set("--pg-glass", `rgba(${channels(glass)}, ${opacity})`);
		set("--pg-menu", `rgba(${channels(side)}, var(--pg-menu-solid))`);
		set("--pg-thumb", dark ? mix(side, text, 0.2) : mix(side, "#ffffff", 0.7));
		set("--pg-glow", channels(accent).join());
		set("--pg-on-accent", onFill);
		set("--pg-liked-from", fill);
		set("--pg-liked-to", mix(fill, onFill === "#ffffff" ? "#000000" : "#ffffff", 0.3));
	}
	applyColors();

	while (!window.Spicetify?.Platform?.LibraryAPI || !Spicetify.Platform.History) {
		await new Promise((done) => setTimeout(done, 200));
	}
	const { LibraryAPI, History } = Spicetify.Platform;

	// Windows draws its window buttons in a box that ignores Spotify's zoom. Measure the zoom, and make the box as high as our top bar.
	const fitWindowButtons = async () => {
		const zoom = outerWidth / innerWidth;
		if (!(zoom > 0.5 && zoom < 3)) return; // minimized
		root.style.setProperty("--pg-zoom", zoom);
		const height = Math.round(64 * zoom);
		const api = Spicetify.Platform.ControlMessageAPI;
		try {
			await (api.setTitlebarHeight ? api.setTitlebarHeight(height) : api._updateUiClient.updateTitlebarHeight({ height }));
			root.classList.add("pg-window-box");
		} catch (error) {
			console.error("[Essential]", error); // the box stays a little darker than the bar
			root.classList.remove("pg-window-box");
		}
	};
	if (root.classList.contains("spotify__os--is-windows")) {
		addEventListener("resize", fitWindowButtons);
		fitWindowButtons();
	}

	const el = (tag, props, ...children) => {
		const node = Object.assign(document.createElement(tag), props);
		node.append(...children);
		return node;
	};

	const svg = (paths) =>
		`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
	const HEART = '<path d="M8 13.6 2.9 8.5a3.2 3.2 0 0 1 4.6-4.6l.5.5.5-.5a3.2 3.2 0 0 1 4.6 4.6z"/>';

	// Drag the rows of a list up and down, or press Alt with an arrow key. The row moves at once, then `move(row, side, target)` saves it.
	const sortable = (list, move, redraw) => {
		let dragged;
		let redrawAfter = false;
		const place = (row, side, target) => {
			target[side](row);
			move(row, side, target);
		};
		const dropPlace = (event) => {
			const target = event.target.closest('[draggable="true"]');
			if (!dragged || !target || target === dragged) return;
			const { top, height } = target.getBoundingClientRect();
			return { target, side: event.clientY < top + height / 2 ? "before" : "after" };
		};
		const markDrop = (spot) => {
			list.querySelector("[data-drop]")?.removeAttribute("data-drop");
			if (spot) spot.target.dataset.drop = spot.side;
		};
		const on = (type, handler) =>
			list.addEventListener(type, (event) => {
				event.stopPropagation(); // Spotify listens for drags on the whole page
				handler(event);
			});
		on("dragstart", (event) => {
			dragged = event.target.closest('[draggable="true"]');
			event.dataTransfer.clearData(); // a link would bring its address
			event.dataTransfer.effectAllowed = "move";
			event.dataTransfer.setData("application/x-essential-row", dragged.title);
		});
		on("dragover", (event) => {
			const spot = dropPlace(event);
			if (spot) event.preventDefault(); // allows the drop
			markDrop(spot);
		});
		on("dragleave", () => markDrop());
		on("drop", (event) => {
			event.preventDefault();
			const spot = dropPlace(event);
			if (spot) place(dragged, spot.side, spot.target);
		});
		on("dragend", () => {
			dragged = undefined;
			markDrop();
			if (redrawAfter) redraw();
			redrawAfter = false;
		});
		list.addEventListener("keydown", (event) => {
			const up = event.key === "ArrowUp";
			if (!event.altKey || !(up || event.key === "ArrowDown")) return;
			event.preventDefault();
			event.stopPropagation();
			const row = event.target;
			const target = up ? row.previousElementSibling : row.nextElementSibling;
			if (!target?.draggable) return;
			place(row, up ? "before" : "after", target);
			row.focus();
		});
		// Redrawing would take away the row being dragged, so it waits. Returns whether it does.
		return { wait: () => (redrawAfter = !!dragged?.isConnected) };
	};
	const SORT_KEYS = "Alt+ArrowUp Alt+ArrowDown";

	const goTo = (path) => ({
		href: path,
		onclick: (event) => {
			event.preventDefault();
			History.push(path);
		},
	});

	const markActive = () => {
		for (const a of nav.querySelectorAll("a")) {
			if (a.getAttribute("href") === History.location.pathname) a.setAttribute("aria-current", "page");
			else a.removeAttribute("aria-current");
		}
	};

	// Playlists inside Spotify folders only come back once their folder is listed as expanded.
	async function fetchLibrary(kind) {
		const filters = [LibraryAPI.getContentsPrimaryFilterId(kind)];
		const isFolder = (item) => /:folder:/.test(item.uri);
		let folders = [];
		for (;;) {
			const { items } = await LibraryAPI.getContents({ filters, expandedFolders: folders, offset: 0, limit: 5000 });
			const found = items.filter(isFolder).map((item) => item.uri);
			if (found.length <= folders.length) return items.filter((item) => item.uri.startsWith(`spotify:${kind}:`));
			folders = found;
		}
	}

	const imageUrl = (url = "") =>
		url
			.replace("spotify:image:", "https://i.scdn.co/image/")
			.replace(/^spotify:mosaic:(.+)/, (_, ids) => `https://mosaic.scdn.co/300/${ids.replaceAll(":", "")}`);

	// The label is hidden when the sidebar is collapsed, so the title names the row too.
	const shelfItem = (name, path, className, icon, image) => {
		const cover = el("i", { className: "pg-cover", innerHTML: svg(icon) });
		if (image) cover.append(el("img", { alt: "", draggable: false, loading: "lazy", src: imageUrl(image), onerror: ({ target }) => target.remove() }));
		return el("a", { className, title: name, ...goTo(path) }, cover, el("b", { textContent: name }));
	};

	const SHELVES = [
		{ label: "Mine", name: "My playlists", kind: "playlist", keep: (item) => item.isOwnedBySelf },
		{ label: "Liked", name: "Liked playlists", kind: "playlist", keep: (item) => !item.isOwnedBySelf },
		{ label: "Podcasts", name: "Podcasts", kind: "show", keep: () => true },
	];
	let shelf = SHELVES.find(({ label }) => label === localStorage.getItem("pg-shelf")) ?? SHELVES[0];
	let shownItems;
	const list = el("div", { className: "pg-list" });

	// Your own order is kept here, per list, and not in your Spotify account. New ones go on top.
	const orderKey = () => `pg-order-${shelf.label}`;
	const listSorting = sortable(
		list,
		() => localStorage.setItem(orderKey(), JSON.stringify([...list.children].map((row) => row.getAttribute("href")))),
		() => drawShelf()
	);

	async function drawShelf() {
		const { name, kind, keep } = shelf;
		const path = (item) => `/${kind}/${item.uri.split(":").pop()}`;
		const saved = JSON.parse(localStorage.getItem(orderKey()) ?? "[]");
		const position = new Map(saved.map((href, index) => [href, index]));
		const show = (key, nodes) => {
			if (name !== shelf.name || key === shownItems) return; // switched while loading, or nothing changed
			if (listSorting.wait()) return;
			shownItems = key;
			list.replaceChildren(...nodes());
			list.ariaLabel = name;
			markActive();
		};
		try {
			const items = (await fetchLibrary(kind)).filter(keep);
			items.sort((a, b) => (position.get(path(a)) ?? -1) - (position.get(path(b)) ?? -1));
			show(JSON.stringify([name, items.map((item) => [item.uri, item.name, item.images?.[0]?.url])]), () =>
				items.length
					? items.map((item) =>
							Object.assign(
								shelfItem(
									item.name,
									path(item),
									"pg-item",
									'<circle cx="5" cy="12" r="2"/><path d="M7 12V3l6-1v8.5"/><circle cx="11" cy="10.5" r="2"/>',
									item.images?.[0]?.url
								),
								{ draggable: true, ariaKeyShortcuts: SORT_KEYS }
							)
						)
					: [el("p", { textContent: "Nothing here yet" })]
			);
		} catch (error) {
			console.error("[Essential]", error);
			show(`${name} failed`, () => [el("p", { textContent: "Couldn't load" })]);
		}
	}

	// A row of choices to click: { title, content, checked, choose }.
	const switchOf = (name, label, options) => {
		const row = el(
			"div",
			{ className: "pg-switch", ariaLabel: label },
			...options.map(({ title, content, checked, choose }) =>
				el("label", { title }, el("input", { type: "radio", name, ariaLabel: title, checked, onchange: choose }), el("span", {}, content))
			)
		);
		row.setAttribute("role", "radiogroup");
		return row;
	};
	const shelfSwitch = switchOf(
		"pg-shelf",
		"Show",
		SHELVES.map((option) => ({
			title: option.name,
			content: option.label,
			checked: option === shelf,
			choose: () => {
				shelf = option;
				localStorage.setItem("pg-shelf", option.label);
				list.scrollTop = 0;
				drawShelf();
			},
		}))
	);
	list.setAttribute("role", "group");

	// Buttons whose icon and name follow a remembered on/off class.
	// While the window matches `narrow` the class starts on, and changes aren't remembered.
	const switchButton = (host, name, className, icon, label, after = () => {}, narrow) => {
		const button = el("button", { type: "button", className });
		const set = (on) => {
			host().classList.toggle(name, on);
			button.innerHTML = svg(icon(on));
			button.title = button.ariaLabel = label(on);
		};
		const start = () => set(!!narrow?.matches || localStorage.getItem(name) === "1");
		button.isOn = () => host().classList.contains(name);
		button.turn = (on) => {
			if (!narrow?.matches) localStorage.setItem(name, on ? "1" : "0");
			set(on);
			after();
		};
		button.onclick = () => button.turn(!button.isOn());
		narrow?.addEventListener("change", () => {
			start();
			after();
		});
		start();
		return button;
	};

	const themeButton = switchButton(
		() => root,
		"pg-dark",
		"pg-icon pg-theme",
		(dark) =>
			dark
				? '<circle cx="8" cy="8" r="3"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1.1 1.1M11.9 11.9 13 13M13 3l-1.1 1.1M4.1 11.9 3 13"/>'
				: '<path d="M13.5 9.8A6 6 0 0 1 6.2 2.5a6 6 0 1 0 7.3 7.3z"/>',
		(dark) => (dark ? "Switch to light. Hold for colors" : "Switch to dark. Hold for colors"),
		() => {
			applyColors();
			drawColors();
		}
	);

	// Colors: click the light/dark button to switch, hold or right-click it to open them.
	// The round palette has a third for each part of the window, with only the shades that suit it.
	// Around the center goes the hue, with red in the middle of each third (`at`). Outwards it gets stronger.
	const PARTS = [
		{ part: "main", label: "Background", at: -90, dark: { light: 10, most: 45 }, light: { light: 90, most: 55 } },
		{ part: "side", label: "Sidebars", at: 150, dark: { light: 17, most: 38 }, light: { light: 95, most: 70 } },
		{ part: "accent", label: "Highlights", at: 30, dark: { light: 72, most: 100 }, light: { light: 36, most: 85 } },
	];
	const SPREAD = 108; // degrees of each third in use, which leaves a gap between the points
	const CENTER = 0.3; // no color up to here, so the points never meet
	const fromHsl = (hue, saturation, light) => {
		const part = (n) => {
			const at = (n + hue / 30) % 12;
			return 255 * (light / 100 - (saturation / 100) * Math.min(light / 100, 1 - light / 100) * Math.max(-1, Math.min(at - 3, 9 - at, 1)));
		};
		return [part(0), part(8), part(4)];
	};
	const toHsl = (color) => {
		const [red, green, blue] = channels(color).map((v) => v / 255);
		const high = Math.max(red, green, blue);
		const range = high - Math.min(red, green, blue);
		const light = high - range / 2;
		if (!range) return { hue: 0, saturation: 0 };
		const sector = high === red ? ((green - blue) / range + 6) % 6 : high === green ? (blue - red) / range + 2 : (red - green) / range + 4;
		return { hue: sector * 60, saturation: (100 * range) / (1 - Math.abs(2 * light - 1)) };
	};
	const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
	const shade = (part, hue, strength) => fromHsl(hue, strength * part[mode()].most, part[mode()].light);
	// Where a point of the palette lies, with x and y from -1 to 1.
	const readPoint = (part, x, y) => {
		const turn = ((Math.atan2(y, x) * 180) / Math.PI - part.at + 540) % 360 - 180;
		return { hue: (clamp((turn / SPREAD) * 360, -180, 179) + 360) % 360, strength: clamp((Math.hypot(x, y) - CENTER) / (1 - CENTER), 0, 1) };
	};
	const placePoint = (part, { hue, strength }) => {
		const angle = ((part.at + ((((hue + 180) % 360) - 180) / 360) * SPREAD) * Math.PI) / 180;
		const distance = CENTER + strength * (1 - CENTER);
		return [Math.cos(angle) * distance, Math.sin(angle) * distance];
	};
	const partAt = (x, y) =>
		PARTS.reduce((best, part) => {
			const near = ({ at }) => Math.cos(Math.atan2(y, x) - (at * Math.PI) / 180);
			return near(part) > near(best) ? part : best;
		});

	const saveColors = (choice) => {
		colorChoice[mode()] = choice;
		localStorage.setItem("pg-colors", JSON.stringify(colorChoice));
		applyColors();
		drawColors();
	};
	const spots = {}; // part: { hue, strength }
	const move = (part, spot) => {
		spots[part.part] = spot; // a gray keeps its place
		saveColors({ ...colorChoice[mode()], name: currentPalette().name, [part.part]: toHex(shade(part, spot.hue, spot.strength)) });
	};

	const palette = el("canvas", { width: 400, height: 400 });
	const web = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	web.setAttribute("viewBox", "-1 -1 2 2");
	const points = PARTS.map((part) => {
		const point = el("button", { type: "button", className: "pg-point", title: part.label, ariaLabel: `${part.label} color` });
		point.setAttribute("role", "slider");
		point.onkeydown = (event) => {
			const [hue, strength] = { ArrowRight: [12, 0], ArrowLeft: [-12, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[event.key] ?? [];
			if (hue === undefined) return;
			event.preventDefault();
			event.stopPropagation(); // Spotify uses the arrows too
			const spot = spots[part.part];
			move(part, { hue: (spot.hue + hue + 360) % 360, strength: clamp(spot.strength + strength, 0, 1) });
		};
		return point;
	});
	const wheel = el("div", { className: "pg-wheel" }, palette, web, ...points);
	wheel.onmousedown = (event) => event.preventDefault(); // keeps the focus on the point
	wheel.onpointerdown = (event) => {
		if (event.button) return;
		event.preventDefault();
		const { left, top, width } = wheel.getBoundingClientRect();
		const spot = ({ clientX, clientY }) => [((clientX - left) / width) * 2 - 1, ((clientY - top) / width) * 2 - 1];
		const part = partAt(...spot(event));
		const follow = (at) => move(part, readPoint(part, ...spot(at)));
		points[PARTS.indexOf(part)].focus();
		wheel.setPointerCapture(event.pointerId);
		wheel.onpointermove = follow;
		wheel.onlostpointercapture = () => (wheel.onpointermove = null);
		if (!event.target.closest(".pg-point")) follow(event); // picking a point up doesn't move it yet
	};

	const sets = PALETTES.map((set) => {
		const button = el(
			"button",
			{
				type: "button",
				className: "pg-set",
				title: set.name,
				onclick: () => {
					if (set.dark !== (mode() === "dark")) themeButton.turn(set.dark);
					saveColors({ name: set.name });
				},
			},
			el("i"),
			el("span", { textContent: set.name })
		);
		for (const { part } of PARTS) button.style.setProperty(`--${part}`, set[part]);
		return button;
	});
	const colors = el(
		"div",
		{ id: "pg-colors", popover: "auto", ariaLabel: "Colors" },
		el("div", { className: "pg-triad" }, wheel, ...PARTS.map(({ label }) => el("span", { textContent: label }))),
		el("div", { className: "pg-sets" }, ...sets)
	);
	colors.setAttribute("role", "dialog");

	let paintedMode;
	function drawColors() {
		if (paintedMode !== mode()) {
			paintedMode = mode();
			const size = palette.width;
			const context = palette.getContext("2d");
			const image = context.createImageData(size, size);
			for (let i = 0; i < size * size; i++) {
				const x = ((i % size) / size) * 2 - 1;
				const y = (Math.floor(i / size) / size) * 2 - 1;
				const part = partAt(x, y);
				const { hue, strength } = readPoint(part, x, y);
				image.data.set([...shade(part, hue, strength), 255], i * 4);
			}
			context.putImageData(image, 0, 0);
		}
		const set = currentPalette();
		const corners = PARTS.map((part, i) => {
			const color = colorChoice[mode()]?.[part.part] ?? set[part.part];
			const known = spots[part.part];
			if (!known || toHex(shade(part, known.hue, known.strength)) !== color) {
				const { hue, saturation } = toHsl(color);
				spots[part.part] = { hue, strength: clamp(saturation / part[mode()].most, 0, 1) };
			}
			const { hue, strength } = spots[part.part];
			const [x, y] = placePoint(part, spots[part.part]);
			points[i].style.cssText = `left:${(x + 1) * 50}%;top:${(y + 1) * 50}%;background:${color}`;
			points[i].ariaValueNow = Math.round(hue);
			points[i].ariaValueMin = 0;
			points[i].ariaValueMax = 359;
			points[i].ariaValueText = `Hue ${Math.round(hue)}, strength ${Math.round(strength * 100)}%`;
			return [x, y];
		});
		// The spider web: smaller triangles inside, and lines from the middle to the corners and sides.
		const middle = [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / 3);
		const inside = (corner, share) => corner.map((v, axis) => middle[axis] + (v - middle[axis]) * share);
		const halfway = corners.map((corner, i) => corner.map((v, axis) => (v + corners[(i + 1) % 3][axis]) / 2));
		web.innerHTML =
			[1, 0.75, 0.5, 0.25].map((share) => `<polygon points="${corners.map((corner) => inside(corner, share)).join(" ")}"/>`).join("") +
			[...corners, ...halfway].map((end) => `<path d="M${middle}L${end}"/>`).join("");
		for (const [i, button] of sets.entries()) button.ariaPressed = String(PALETTES[i] === set);
	}

	// Pop-ups of the buttons at the bottom of the library open above them.
	const openAbove = (popup, button, draw = () => {}) =>
		popup.addEventListener("beforetoggle", ({ newState }) => {
			if (newState !== "open") return;
			draw();
			const { left, top } = button.getBoundingClientRect();
			popup.style.left = `${clamp(left - 8, 8, Math.max(8, innerWidth - 268 * setting("pg-size")))}px`;
			popup.style.bottom = `${innerHeight - top + 10}px`;
			popup.style.maxHeight = `${top - 18}px`;
		});
	openAbove(colors, themeButton, drawColors);
	// It counts as this pop-up's button, so letting go after holding doesn't close it.
	themeButton.popoverTargetElement = colors;
	let holding;
	let held = false;
	themeButton.onpointerdown = (event) => {
		held = false;
		if (event.button) return;
		holding = setTimeout(() => {
			held = true;
			colors.showPopover();
		}, 350);
	};
	themeButton.onpointerup = themeButton.onpointerleave = () => clearTimeout(holding);
	themeButton.onclick = (event) => {
		event.preventDefault(); // or the click opens the pop-up as well
		if (!held) themeButton.turn(!themeButton.isOn());
		held = false;
	};
	themeButton.oncontextmenu = (event) => {
		event.preventDefault();
		event.stopPropagation();
		colors.showPopover();
	};
	themeButton.onkeydown = (event) => {
		if (event.key !== "ArrowDown") return;
		event.preventDefault();
		event.stopPropagation();
		colors.showPopover();
		points[0].focus();
	};

	// Too narrow for open sidebars: both start as strips. Same width as in user.css.
	const NARROW = matchMedia("(max-width: 1099px)");

	// Settings: every choice is shown as a small sample of itself.
	const samples = {
		"pg-size": () => [el("i"), el("i")], // a cover with its title
		"pg-font": () => ["Aa"],
		"pg-glass": () => [el("i")], // glass on a colorful cover
	};
	const settings = el(
		"div",
		{ id: "pg-settings", popover: "auto", ariaLabel: "Settings" },
		...SETTINGS.flatMap(({ key, label, choices }) => [
			el("h2", { textContent: label }),
			switchOf(
				key,
				label,
				Object.entries(choices).map(([name, value]) => {
					const content = el("b", { className: `pg-sample ${key}` }, ...samples[key]());
					content.style.setProperty("--value", value);
					return {
						title: name,
						content,
						checked: name === chosen(key),
						choose: () => {
							localStorage.setItem(key, name);
							applySettings();
							applyColors();
						},
					};
				})
			),
		])
	);
	settings.setAttribute("role", "dialog");
	const settingsButton = el("button", {
		type: "button",
		className: "pg-icon",
		title: "Size, font and glass",
		ariaLabel: "Size, font and glass",
		innerHTML: svg('<path d="M1.5 4.5H8M12 4.5h2.5M1.5 11.500H4M8 11.500h6.500"/><circle cx="10" cy="4.500" r="1.900"/><circle cx="6" cy="11.500" r="1.900"/>'),
		popoverTargetElement: settings,
	});
	openAbove(settings, settingsButton);

	// The profile picture and the buttons of custom apps such as Marketplace stay where Spotify put them in the page;
	// user.css shows them on top of these two empty spots.
	const footer = el(
		"div",
		{ className: "pg-footer" },
		el("i", { className: "pg-spot-profile" }),
		el("i", { className: "pg-spot-apps" }),
		themeButton,
		settingsButton
	);

	const navBar = el("div", { className: "pg-bar" }, el("h2", { textContent: "Library" }));
	const nav = el(
		"nav",
		{ id: "pg-nav", ariaLabel: "Library" },
		navBar,
		shelfItem("Liked Songs", "/collection/tracks", "pg-item pg-liked", HEART),
		shelfSwitch,
		list,
		footer
	);
	const sidebarButton = switchButton(
		() => nav,
		"pg-collapsed",
		"pg-icon",
		() => '<rect x="1.5" y="2.5" width="13" height="11" rx="2.5"/><path d="M6 2.5v11"/>',
		(collapsed) => (collapsed ? "Expand sidebar" : "Collapse sidebar"),
		undefined,
		NARROW
	);
	navBar.append(sidebarButton);

	// The inner edge of a sidebar. `towards` is 1 when dragging right makes it wider, -1 when left does.
	// Dragged smaller than 140px it becomes the strip of covers (`strip` is its button), and the strip can be dragged open.
	// Widths are kept without the zoom of the chosen size; user.css sets the limits.
	const resizeEdge = (name, label, bar, towards, strip) => {
		const edge = el("div", { className: "pg-resize", tabIndex: 0, title: "Drag to resize, double-click to reset", ariaLabel: label, ariaOrientation: "vertical" });
		edge.setAttribute("role", "separator");
		const size = () => setting("pg-size");
		const width = () => Math.round(bar().getBoundingClientRect().width / size());
		const set = (value) => {
			root.style.setProperty(`--${name}`, `${value}px`);
			edge.ariaValueNow = width();
		};
		const save = () => {
			set(width()); // what fits, not how far the mouse went
			localStorage.setItem(name, width());
		};
		const direction = () => (document.dir === "rtl" ? -towards : towards);
		edge.onmousedown = (event) => event.preventDefault(); // or the browser drags the playlist next to it
		edge.onpointerdown = (event) => {
			if (event.button) return;
			edge.setPointerCapture(event.pointerId);
			const from = event.clientX;
			const start = width();
			const before = root.style.getPropertyValue(`--${name}`);
			edge.onpointermove = ({ clientX }) => {
				const wanted = start + ((clientX - from) * direction()) / size();
				if (wanted < 140 !== strip.isOn()) strip.turn(wanted < 140);
				if (!strip.isOn()) set(wanted);
			};
			edge.onlostpointercapture = () => {
				edge.onpointermove = null;
				if (strip.isOn()) root.style.setProperty(`--${name}`, before); // opens at its last width
				else if (width() !== start) save();
			};
		};
		edge.onfocus = () => (edge.ariaValueNow = width());
		edge.ondblclick = () => {
			root.style.removeProperty(`--${name}`);
			localStorage.removeItem(name);
		};
		edge.onkeydown = (event) => {
			const step = { ArrowRight: 16, ArrowLeft: -16 }[event.key];
			if (!step || strip.isOn()) return;
			event.preventDefault();
			event.stopPropagation(); // or Spotify skips in the song
			set(width() + step * direction());
			save();
		};
		if (Number(localStorage.getItem(name))) root.style.setProperty(`--${name}`, `${Number(localStorage.getItem(name))}px`);
		return edge;
	};
	nav.append(resizeEdge("pg-nav-width", "Library width", () => nav.parentElement, 1, sidebarButton));

	const now = el("header");
	const lyrics = el("div", { className: "pg-lyrics", tabIndex: 0, ariaLabel: "Lyrics" });
	lyrics.setAttribute("role", "region");
	const next = el("section");
	const panel = el("aside", { id: "pg-panel", hidden: true, ariaLabel: "Lyrics and queue" }, now, lyrics, next);
	const showsQueue = () => panel.classList.contains("pg-queue");
	const lyricsButton = switchButton(
		() => panel,
		"pg-queue",
		"pg-icon",
		(queue) =>
			queue
				? '<rect x="5.5" y="1.5" width="5" height="8" rx="2.5"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2"/>'
				: '<path d="M2 3.5h12M2 8h12M2 12.5h7"/>',
		(queue) => (queue ? "Show lyrics" : "Show queue"),
		() => drawPanel()
	);

	const trackRow = (item, props) =>
		el(
			props ? "button" : "div",
			{ className: "pg-track", ...props },
			el("img", {
				alt: "",
				draggable: false, // so a drag takes the whole row
				src: imageUrl(item.images?.[0]?.url ?? item.album?.images?.[0]?.url),
			}),
			el(
				"div",
				{},
				el("b", { textContent: item.name, title: item.name }),
				el("span", { textContent: (item.artists ?? []).map((artist) => artist.name).join(", ") })
			)
		);

	let shownUri;
	let lines = []; // [{ start, node, words }], empty unless the lyrics are time-synced
	let activeLine;
	let userScrolledAt = 0;
	for (const type of ["wheel", "pointerdown", "keydown"]) {
		lyrics.addEventListener(type, () => (userScrolledAt = Date.now()), { passive: true });
	}

	async function loadLyrics({ uri }) {
		lines = [];
		activeLine = undefined;
		const message = (text) => lyrics.replaceChildren(el("p", { textContent: text }));
		if (!uri.startsWith("spotify:track:")) return message("No lyrics for this one");
		message("Loading lyrics…");
		try {
			const id = uri.split(":").pop();
			const result = await Spicetify.CosmosAsync.get(
				`https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false`
			);
			if (uri !== shownUri) return; // the song changed while loading
			if (result?.code === 404) return message("No lyrics for this one");
			const synced = result.lyrics.syncType !== "UNSYNCED";
			const parsed = result.lyrics.lines.map(({ startTimeMs, words }, index, all) => {
				const start = Number(startTimeMs);
				const node = synced
					? el("button", { type: "button", onclick: () => Spicetify.Player.seek(start) })
					: el("p");
				if (!synced || !words) {
					node.textContent = words || "♪";
					return { start, node, words: [] };
				}
				// Spotify only times whole lines, so spread each line over its words by length.
				// shortcut: estimated timing, drifts on held notes; use real word timings if Spotify ever sends them.
				const nextStart = Number(all[index + 1]?.startTimeMs ?? Infinity);
				const perLetter = Math.min((nextStart - start) / words.length, 110);
				const spans = [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(words)].map((part) => ({
					start: start + part.index * perLetter,
					node: el("span", { textContent: part.segment }),
				}));
				node.append(...spans.map((span) => span.node));
				return { start, node, words: spans };
			});
			lyrics.replaceChildren(...parsed.map(({ node }) => node));
			lyrics.scrollTop = 0;
			if (synced) lines = parsed;
			followLyrics();
		} catch (error) {
			console.error("[Essential]", error);
			if (uri === shownUri) message("Couldn't load lyrics");
		}
	}

	function followLyrics() {
		const position = Spicetify.Player.getProgress();
		const index = lines.findLastIndex(({ start }) => start <= position);
		for (const word of lines[index]?.words ?? []) word.node.classList.toggle("pg-sung", word.start <= position);
		const line = lines[index]?.node;
		if (line === activeLine) return;
		lines.forEach(({ node }, i) => node.classList.toggle("pg-past", i < index));
		activeLine?.removeAttribute("aria-current");
		line?.setAttribute("aria-current", "true");
		activeLine = line;
		// Leave the scroll position alone for a moment after the user moves it.
		if (!line || Date.now() - userScrolledAt < 4000) return;
		lyrics.scrollTo({
			top: line.offsetTop - lyrics.clientHeight / 3,
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
		});
	}

	// Jumps to this song and drops the ones before it, like Spotify's own queue.
	const playable = (item) =>
		trackRow(item, {
			type: "button",
			title: item.name,
			item,
			draggable: true,
			ariaKeyShortcuts: SORT_KEYS,
			onclick: () => Spicetify.Player.origin.skipToNext({ uri: item.uri, uid: item.uid }),
		});

	// `side` is "before" or "after".
	async function moveSong(row, side, target) {
		const id = ({ item: { uri, uid } }) => ({ uri, uid });
		try {
			await Spicetify.Player.origin.reorderQueue([id(row)], { [side]: id(target) });
		} catch (error) {
			console.error("[Essential]", error);
			Spicetify.showNotification("Couldn't move the song", true);
			drawPanel();
		}
	}
	const songSorting = sortable(next, moveSong, () => drawPanel());

	// Read Spotify's own state: Spicetify.Player.data can fill in late without a songchange event.
	const nowPlaying = () => Spicetify.Player?.origin?._state?.item;

	const panelButton = switchButton(
		() => root,
		"pg-panel-closed",
		"pg-icon",
		() => '<rect x="1.5" y="2.5" width="13" height="11" rx="2.5"/><path d="M10 2.5v11"/>',
		(closed) => (closed ? "Expand lyrics and queue" : "Collapse to queue covers"),
		() => drawPanel(),
		NARROW
	);
	panel.prepend(el("div", { className: "pg-bar" }, panelButton, lyricsButton));
	panel.append(resizeEdge("pg-panel-width", "Lyrics and queue width", () => panel, -1, panelButton));

	function drawPanel() {
		panel.hidden = false;
		const item = nowPlaying();
		if (!item) {
			shownUri = undefined;
			lines = [];
			now.replaceChildren(el("p", { textContent: "Nothing playing" }));
			lyrics.replaceChildren();
			next.replaceChildren();
			return;
		}
		if (item.uri !== shownUri) {
			shownUri = item.uri;
			userScrolledAt = 0;
			now.replaceChildren(trackRow(item));
			loadLyrics(item);
		}
		if (songSorting.wait()) return;
		const focused = document.activeElement?.item?.uid;
		const { queued = [], nextUp = [] } = Spicetify.Player.origin.getQueue() ?? {};
		const upcoming = [...queued, ...nextUp].filter(({ name }) => name).slice(0, showsQueue() || root.classList.contains("pg-panel-closed") ? 50 : 4);
		next.replaceChildren(...(upcoming.length ? [el("h2", { textContent: "Up next" }), ...upcoming.map(playable)] : []));
		if (focused) [...next.children].find((row) => row.item?.uid === focused)?.focus({ preventScroll: true });
	}

	const devices = el("div", { id: "pg-devices", popover: "auto", ariaLabel: "Play on" });
	devices.setAttribute("role", "dialog");
	const devicesButton = el("button", {
		type: "button",
		className: "pg-icon pg-devices-button",
		title: "Choose where to play",
		ariaLabel: "Choose where to play",
		popoverTargetElement: devices,
		innerHTML:
			'<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M2 11V8a6 6 0 0 1 12 0v3"/><rect x="1.5" y="9.5" width="3" height="5" rx="1.2"/><rect x="11.5" y="9.5" width="3" height="5" rx="1.2"/></svg>',
	});

	async function drawDevices() {
		const { ConnectAPI, ConnectTransferAPI, AudioOutputDevicesAPI, ExclusiveModeAPI } = Spicetify.Platform;
		const { devices: all = [], activeDevice } = ConnectAPI.getState() ?? {};
		const remote = activeDevice && !activeDevice.isLocal;
		const outputs = AudioOutputDevicesAPI.devices;
		const chosen = await ExclusiveModeAPI.getSelectedAudioOutputDevice();
		// Nothing chosen means Spotify follows the Mac's default output.
		const output = outputs.find(({ id }) => id === chosen) ?? outputs.find(({ isDefaultDevice }) => isDefaultDevice);

		const option = (name, current, disabled, choose) => {
			const button = el("button", { type: "button", disabled, textContent: name, title: name });
			if (current) button.setAttribute("aria-current", "true");
			button.onclick = async () => {
				devices.hidePopover();
				try {
					await choose();
				} catch (error) {
					console.error("[Essential]", error);
					Spicetify.showNotification(`Couldn't switch to ${name}`, true);
				}
			};
			return button;
		};
		const others = all.filter(({ isLocal }) => !isLocal);
		devices.replaceChildren(
			el("h2", { textContent: "This computer" }),
			...outputs.map(({ id, name }) =>
				option(name, !remote && id === output?.id, false, async () => {
					await ExclusiveModeAPI.setSelectedAudioOutputDevice(id);
					if (remote) await ConnectTransferAPI.pullToLocalDevice({}, "move-playback");
				})
			),
			el("h2", { textContent: "Other devices" }),
			...(others.length
				? others.map(({ id, name, isActive, isDisabled }) =>
						option(name, isActive, !!isDisabled, () => ConnectAPI.transferPlayback(id, {}))
					)
				: [el("p", { textContent: "None found. Open Spotify on your phone or speaker." })])
		);
	}
	const showDevices = () =>
		drawDevices().catch((error) => {
			console.error("[Essential]", error);
			devices.replaceChildren(el("p", { textContent: "Couldn't load devices" }));
		});
	devices.addEventListener("beforetoggle", ({ newState }) => {
		if (newState !== "open") return;
		const button = devicesButton.getBoundingClientRect();
		devices.style.right = `${Math.max(8, innerWidth - button.right - 40)}px`;
		devices.style.bottom = `${innerHeight - button.top + 24}px`;
		showDevices();
		Spicetify.Platform.ConnectAPI?.updateListOfDevices().catch(console.error);
	});

	// Spotify's + opens the playlist picker once a song is in any playlist. A heart takes its place: one click, Liked Songs only.
	// The player's class names differ between Spotify versions, so there are a few to try.
	const PLAYER_SONG = '.main-nowPlayingWidget-actionButtonWrapper, .main-nowPlayingBar-left, [data-testid="now-playing-widget"]';
	const SAVE_BUTTONS = `.main-trackList-curationButton, :is(${PLAYER_SONG}) button[aria-checked]`;

	// Rows don't carry their song in the page, so read it from React. React keeps two copies of each node; only the live one is current.
	const liveFiber = (fiber) => {
		if (!fiber.return) return fiber.stateNode?.current;
		let child = liveFiber(fiber.return)?.child;
		while (child && child !== fiber && child !== fiber.alternate) child = child.sibling;
		return child;
	};
	const songOf = (button) => {
		let fiber = button[Object.keys(button).find((key) => key.startsWith("__reactFiber$"))];
		while (fiber && typeof fiber.memoizedProps?.uri !== "string") fiber = fiber.return;
		const uri = (fiber && liveFiber(fiber)?.memoizedProps.uri) ?? (button.closest(PLAYER_SONG) && nowPlaying()?.uri);
		return uri?.startsWith("spotify:track:") ? uri : undefined;
	};

	async function toggleLike(event) {
		event.stopPropagation(); // or the row takes the click too
		const { uri } = event.currentTarget;
		const liked = LibraryAPI.containsSync(uri);
		try {
			const saving = LibraryAPI[liked ? "remove" : "add"]({ uris: [uri] });
			drawHearts();
			await saving;
		} catch (error) {
			console.error("[Essential]", error);
			Spicetify.showNotification("Couldn't update Liked Songs", true);
		}
		drawHearts();
	}

	function drawHearts() {
		for (const heart of document.querySelectorAll(".pg-heart")) {
			if (!heart.nextElementSibling?.matches(SAVE_BUTTONS)) heart.remove();
		}
		const unchecked = new Set();
		for (const button of document.querySelectorAll(SAVE_BUTTONS)) {
			const uri = songOf(button);
			let heart = button.previousElementSibling;
			if (!heart?.classList.contains("pg-heart")) heart = undefined;
			if (!uri) {
				heart?.remove(); // podcasts and the like keep Spotify's own button
				continue;
			}
			if (!heart) {
				heart = el("button", { type: "button", className: "pg-icon pg-heart", innerHTML: svg(HEART), onclick: toggleLike });
				heart.ondblclick = (event) => event.stopPropagation(); // a double click on a row plays it
				button.before(heart);
			}
			if (heart.uri !== uri) unchecked.add((heart.uri = uri));
			const liked = !!LibraryAPI.containsSync(uri);
			heart.tabIndex = button.tabIndex;
			heart.ariaPressed = String(liked);
			heart.ariaLabel = "Liked";
			heart.title = liked ? "Remove from Liked Songs" : "Add to Liked Songs";
		}
		if (unchecked.size) LibraryAPI.contains(...unchecked).then(drawHearts, (error) => console.error("[Essential]", error));
	}
	LibraryAPI.getEvents().addListener("operation_complete", drawHearts);

	// Spotify can rebuild its layout, so put ours back when that happens.
	let drawing;
	const mount = () => {
		for (const [selector, node] of [
			[".Root__nav-bar", nav],
			[".Root__top-container", panel],
			[".main-nowPlayingBar-extraControls", devicesButton],
			[".Root__top-container", devices],
			[".Root__top-container", colors],
			[".Root__top-container", settings],
		]) {
			const parent = document.querySelector(selector);
			if (parent && node.parentElement !== parent) parent.append(node);
		}
		footer.style.setProperty("--apps", document.querySelectorAll(".custom-navlink").length);
		drawing ??= requestAnimationFrame(() => {
			drawing = undefined;
			drawHearts();
		});
	};
	// characterData: Spotify swaps a song's text in place when the song changes.
	new MutationObserver(mount).observe(document.body, { childList: true, characterData: true, subtree: true });
	mount();
	History.listen(() => {
		markActive();
		drawShelf(); // picks up new playlists
	});
	drawShelf();
	markActive();

	while (!Spicetify.Player?.origin?._events || !Spicetify.CosmosAsync) {
		await new Promise((done) => setTimeout(done, 200));
	}
	Spicetify.Player.origin._events.addListener("update", () => {
		if (nowPlaying()?.uri !== shownUri) drawPanel();
	});
	Spicetify.Player.addEventListener("onprogress", followLyrics);
	Spicetify.Player.origin._events.addListener("queue_update", drawPanel);
	drawPanel();

	while (!Spicetify.Platform.ConnectAPI) {
		await new Promise((done) => setTimeout(done, 200));
	}
	// Devices found while the pop-up is open appear in it.
	Spicetify.Platform.ConnectAPI.getEvents().addListener("update", () => {
		if (devices.matches(":popover-open")) showDevices();
	});
})();
