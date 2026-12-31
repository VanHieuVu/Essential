(async function essential() {
	const root = document.documentElement;
	root.classList.toggle("pg-dark", localStorage.getItem("pg-dark") === "1");

	const SIZES = { Small: 0.9, Normal: 1, Large: 1.15 };
	const savedSize = () => (Object.hasOwn(SIZES, localStorage.getItem("pg-size")) ? localStorage.getItem("pg-size") : "Normal");
	const applySize = () => root.style.setProperty("--pg-size", SIZES[savedSize()]);
	applySize();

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

	const shelfSwitch = el(
		"div",
		{ className: "pg-switch", ariaLabel: "Show" },
		...SHELVES.map((option) =>
			el(
				"label",
				{ title: option.name },
				el("input", {
					type: "radio",
					name: "pg-shelf",
					ariaLabel: option.name,
					checked: option === shelf,
					onchange: () => {
						shelf = option;
						localStorage.setItem("pg-shelf", option.label);
						list.scrollTop = 0;
						drawShelf();
					},
				}),
				el("span", { textContent: option.label })
			)
		)
	);
	shelfSwitch.setAttribute("role", "radiogroup");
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
		"main-globalNav-navLink pg-theme",
		(dark) =>
			dark
				? '<circle cx="8" cy="8" r="3"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1.1 1.1M11.9 11.9 13 13M13 3l-1.1 1.1M4.1 11.9 3 13"/>'
				: '<path d="M13.5 9.8A6 6 0 0 1 6.2 2.5a6 6 0 1 0 7.3 7.3z"/>',
		(dark) => (dark ? "Switch to light theme" : "Switch to dark theme")
	);

	// Too narrow for open sidebars: both start as strips. Same width as in user.css.
	const NARROW = matchMedia("(max-width: 1099px)");

	const navBar = el("div", { className: "pg-bar" }, el("h2", { textContent: "Library" }));
	const nav = el(
		"nav",
		{ id: "pg-nav", ariaLabel: "Library" },
		navBar,
		shelfItem("Liked Songs", "/collection/tracks", "pg-item pg-liked", HEART),
		shelfSwitch,
		list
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
		const size = () => SIZES[savedSize()];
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
			[".main-globalNav-searchContainer", themeButton],
			[".main-nowPlayingBar-extraControls", devicesButton],
			[".Root__top-container", devices],
		]) {
			const parent = document.querySelector(selector);
			if (parent && node.parentElement !== parent) parent.append(node);
		}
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

	// Profile menu > Interface size
	const sizeItems = Object.keys(SIZES).map(
		(name) =>
			new Spicetify.Menu.Item(name, name === savedSize(), () => {
				localStorage.setItem("pg-size", name);
				applySize();
				for (const item of sizeItems) item.setState(item.children === name);
			})
	);
	new Spicetify.Menu.SubMenu("Interface size", sizeItems).register();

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
