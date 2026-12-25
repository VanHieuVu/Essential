(async function paperGlass() {
	const root = document.documentElement;
	root.classList.toggle("pg-dark", localStorage.getItem("pg-dark") === "1");

	while (!window.Spicetify?.Platform?.LibraryAPI || !Spicetify.Platform.History) {
		await new Promise((done) => setTimeout(done, 200));
	}
	const { LibraryAPI, History } = Spicetify.Platform;

	const el = (tag, props, ...children) => {
		const node = Object.assign(document.createElement(tag), props);
		node.append(...children);
		return node;
	};

	// The label is hidden when the sidebar is collapsed, so the title names the row too.
	const row = (tag, emoji, text, props = {}) =>
		el(
			tag,
			{ title: text, ...props },
			el("span", { className: "pg-emoji", ariaHidden: "true", textContent: emoji }),
			el("span", { className: "pg-label", textContent: text })
		);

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

	// Reloads each time it is opened, so new playlists show up.
	function folder(emoji, title, kind, keep = () => true) {
		const key = `pg-open:${title}`;
		const list = el("div");
		const box = el("details", { open: localStorage.getItem(key) === "1" }, row("summary", emoji, title), list);
		box.firstChild.onclick = (event) => {
			if (!nav.classList.contains("pg-collapsed")) return;
			event.preventDefault();
			box.open = true;
			sidebarButton.click();
		};
		box.ontoggle = async () => {
			localStorage.setItem(key, box.open ? "1" : "0");
			if (!box.open) return;
			try {
				const items = (await fetchLibrary(kind)).filter(keep);
				list.replaceChildren(
					...(items.length
						? items.map((item) =>
								el("a", { title: item.name, textContent: item.name, ...goTo(`/${kind}/${item.uri.split(":").pop()}`) })
							)
						: [el("p", { textContent: "Nothing here yet" })])
				);
				markActive();
			} catch (error) {
				console.error("[PaperGlass]", error);
				list.replaceChildren(el("p", { textContent: "Couldn't load" }));
			}
		};
		return box;
	}

	// Buttons whose icon and name follow a remembered on/off class.
	const switchButton = (host, name, className, icon, label, after = () => {}) => {
		const button = el("button", { type: "button", className });
		const draw = () => {
			const on = host().classList.contains(name);
			button.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon(on)}</svg>`;
			button.title = button.ariaLabel = label(on);
		};
		button.onclick = () => {
			localStorage.setItem(name, host().classList.toggle(name) ? "1" : "0");
			draw();
			after();
		};
		host().classList.toggle(name, localStorage.getItem(name) === "1");
		draw();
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

	const nav = el(
		"nav",
		{ id: "pg-nav", ariaLabel: "Library" },
		el(
			"div",
			{},
			row("a", "❤️", "Liked Songs", { className: "pg-top", ...goTo("/collection/tracks") }),
			folder("📁", "My playlists", "playlist", (item) => item.isOwnedBySelf),
			folder("💿", "Liked playlists", "playlist", (item) => !item.isOwnedBySelf),
			folder("🎙️", "Podcasts", "show")
		)
	);
	const sidebarButton = switchButton(
		() => nav,
		"pg-collapsed",
		"pg-icon",
		() => '<rect x="1.5" y="2.5" width="13" height="11" rx="2.5"/><path d="M6 2.5v11"/>',
		(collapsed) => (collapsed ? "Expand sidebar" : "Collapse sidebar")
	);
	nav.prepend(sidebarButton);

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
				src: (item.images?.[0]?.url ?? item.album?.images?.[0]?.url ?? "").replace("spotify:image:", "https://i.scdn.co/image/"),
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
			console.error("[PaperGlass]", error);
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
			onclick: () => Spicetify.Player.origin.skipToNext({ uri: item.uri, uid: item.uid }),
		});

	// Read Spotify's own state: Spicetify.Player.data can fill in late without a songchange event.
	const nowPlaying = () => Spicetify.Player?.origin?._state?.item;

	const panelButton = switchButton(
		() => root,
		"pg-panel-closed",
		"pg-icon",
		() => '<rect x="1.5" y="2.5" width="13" height="11" rx="2.5"/><path d="M10 2.5v11"/>',
		(closed) => (closed ? "Expand lyrics and queue" : "Collapse to queue covers"),
		() => drawPanel()
	);
	panel.prepend(el("div", { className: "pg-bar" }, panelButton, lyricsButton));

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
		const { queued = [], nextUp = [] } = Spicetify.Player.origin.getQueue() ?? {};
		const upcoming = [...queued, ...nextUp].filter(({ name }) => name).slice(0, showsQueue() || root.classList.contains("pg-panel-closed") ? 50 : 4);
		next.replaceChildren(...(upcoming.length ? [el("h2", { textContent: "Up next" }), ...upcoming.map(playable)] : []));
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
					console.error("[PaperGlass]", error);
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
			console.error("[PaperGlass]", error);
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

	// Spotify can rebuild its layout, so put ours back when that happens.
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
	};
	new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
	mount();
	History.listen(markActive);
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
