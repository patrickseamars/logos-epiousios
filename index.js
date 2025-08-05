const {
	Client,
	GatewayIntentBits,
	SlashCommandBuilder,
	EmbedBuilder,
	PermissionFlagsBits,
} = require("discord.js");
const fs = require("fs").promises;
const path = require("path");
const cron = require("node-cron");

// Bible books with their chapter counts
const BIBLE_BOOKS = {
	// Old Testament
	Genesis: 50,
	Exodus: 40,
	Leviticus: 27,
	Numbers: 36,
	Deuteronomy: 34,
	Joshua: 24,
	Judges: 21,
	Ruth: 4,
	"1 Samuel": 31,
	"2 Samuel": 24,
	"1 Kings": 22,
	"2 Kings": 25,
	"1 Chronicles": 29,
	"2 Chronicles": 36,
	Ezra: 10,
	Nehemiah: 13,
	Esther: 10,
	Job: 42,
	Psalms: 150,
	Proverbs: 31,
	Ecclesiastes: 12,
	"Song of Solomon": 8,
	Isaiah: 66,
	Jeremiah: 52,
	Lamentations: 5,
	Ezekiel: 48,
	Daniel: 12,
	Hosea: 14,
	Joel: 3,
	Amos: 9,
	Obadiah: 1,
	Jonah: 4,
	Micah: 7,
	Nahum: 3,
	Habakkuk: 3,
	Zephaniah: 3,
	Haggai: 2,
	Zechariah: 14,
	Malachi: 4,

	// New Testament
	Matthew: 28,
	Mark: 16,
	Luke: 24,
	John: 21,
	Acts: 28,
	Romans: 16,
	"1 Corinthians": 16,
	"2 Corinthians": 13,
	Galatians: 6,
	Ephesians: 6,
	Philippians: 4,
	Colossians: 4,
	"1 Thessalonians": 5,
	"2 Thessalonians": 3,
	"1 Timothy": 6,
	"2 Timothy": 4,
	Titus: 3,
	Philemon: 1,
	Hebrews: 13,
	James: 5,
	"1 Peter": 5,
	"2 Peter": 3,
	"1 John": 5,
	"2 John": 1,
	"3 John": 1,
	Jude: 1,
	Revelation: 22,
};

// Predefined book series
const BOOK_SERIES = {
	new_testament: [
		"Matthew",
		"Mark",
		"Luke",
		"John",
		"Acts",
		"Romans",
		"1 Corinthians",
		"2 Corinthians",
		"Galatians",
		"Ephesians",
		"Philippians",
		"Colossians",
		"1 Thessalonians",
		"2 Thessalonians",
		"1 Timothy",
		"2 Timothy",
		"Titus",
		"Philemon",
		"Hebrews",
		"James",
		"1 Peter",
		"2 Peter",
		"1 John",
		"2 John",
		"3 John",
		"Jude",
		"Revelation",
	],
	old_testament: [
		"Genesis",
		"Exodus",
		"Leviticus",
		"Numbers",
		"Deuteronomy",
		"Joshua",
		"Judges",
		"Ruth",
		"1 Samuel",
		"2 Samuel",
		"1 Kings",
		"2 Kings",
		"1 Chronicles",
		"2 Chronicles",
		"Ezra",
		"Nehemiah",
		"Esther",
		"Job",
		"Psalms",
		"Proverbs",
		"Ecclesiastes",
		"Song of Solomon",
		"Isaiah",
		"Jeremiah",
		"Lamentations",
		"Ezekiel",
		"Daniel",
		"Hosea",
		"Joel",
		"Amos",
		"Obadiah",
		"Jonah",
		"Micah",
		"Nahum",
		"Habakkuk",
		"Zephaniah",
		"Haggai",
		"Zechariah",
		"Malachi",
	],
	pentateuch: ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"],
	gospels: ["Matthew", "Mark", "Luke", "John"],
	paul_letters: [
		"Romans",
		"1 Corinthians",
		"2 Corinthians",
		"Galatians",
		"Ephesians",
		"Philippians",
		"Colossians",
		"1 Thessalonians",
		"2 Thessalonians",
		"1 Timothy",
		"2 Timothy",
		"Titus",
		"Philemon",
	],
	general_epistles: [
		"Hebrews",
		"James",
		"1 Peter",
		"2 Peter",
		"1 John",
		"2 John",
		"3 John",
		"Jude",
	],
	wisdom: ["Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon"],
	major_prophets: ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel"],
	minor_prophets: [
		"Hosea",
		"Joel",
		"Amos",
		"Obadiah",
		"Jonah",
		"Micah",
		"Nahum",
		"Habakkuk",
		"Zephaniah",
		"Haggai",
		"Zechariah",
		"Malachi",
	],
};

class BibleReadingBot {
	constructor() {
		this.client = new Client({
			intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
		});

		this.dataFile = path.join(__dirname, "bible_reading_data.json");
		this.readingPlans = new Map();

		this.setupEventHandlers();
		this.setupCommands();
	}

	async loadData() {
		try {
			const data = await fs.readFile(this.dataFile, "utf8");
			const parsed = JSON.parse(data);

			// Convert plain objects back to Map entries
			for (const [guildId, plans] of Object.entries(parsed)) {
				this.readingPlans.set(guildId, new Map(Object.entries(plans)));
			}

			console.log("Data loaded successfully");
		} catch (error) {
			if (error.code !== "ENOENT") {
				console.error("Error loading data:", error);
			}
			console.log("Starting with empty data");
		}
	}

	async saveData() {
		try {
			// Convert Maps to plain objects for JSON serialization
			const dataToSave = {};
			for (const [guildId, plans] of this.readingPlans.entries()) {
				dataToSave[guildId] = Object.fromEntries(plans);
			}

			await fs.writeFile(this.dataFile, JSON.stringify(dataToSave, null, 2));
			console.log("Data saved successfully");
		} catch (error) {
			console.error("Error saving data:", error);
		}
	}

	setupEventHandlers() {
		this.client.once("ready", async () => {
			console.log(`Bot is ready! Logged in as ${this.client.user.tag}`);
			await this.loadData();
			this.startDailyNotifications();
		});

		this.client.on("interactionCreate", async (interaction) => {
			if (!interaction.isChatInputCommand()) return;
			await this.handleCommand(interaction);
		});
	}

	setupCommands() {
		const commands = [
			new SlashCommandBuilder()
				.setName("add-reading-plan")
				.setDescription("Add a new daily Bible reading plan")
				.addStringOption((option) =>
					option
						.setName("name")
						.setDescription(
							'Name for this reading plan (e.g., "Psalms", "NT Reading")'
						)
						.setRequired(true)
				)
				.addStringOption((option) =>
					option
						.setName("books")
						.setDescription(
							"Bible book(s) to read - separate multiple books with commas"
						)
						.setRequired(true)
				)
				.addIntegerOption((option) =>
					option
						.setName("start-chapter")
						.setDescription("Starting chapter for first book (default: 1)")
						.setMinValue(1)
				)
				.addChannelOption((option) =>
					option
						.setName("channel")
						.setDescription(
							"Channel for notifications (default: current channel)"
						)
				),

			new SlashCommandBuilder()
				.setName("add-book-series")
				.setDescription("Add a reading plan with predefined book series")
				.addStringOption((option) =>
					option
						.setName("name")
						.setDescription("Name for this reading plan")
						.setRequired(true)
				)
				.addStringOption((option) =>
					option
						.setName("series")
						.setDescription("Predefined book series")
						.setRequired(true)
						.addChoices(
							{ name: "New Testament", value: "new_testament" },
							{ name: "Old Testament", value: "old_testament" },
							{ name: "Pentateuch (First 5 books)", value: "pentateuch" },
							{ name: "Gospels", value: "gospels" },
							{ name: "Paul's Letters", value: "paul_letters" },
							{
								name: "General Epistles (Non-Pauline)",
								value: "general_epistles",
							},
							{ name: "Wisdom Literature", value: "wisdom" },
							{ name: "Major Prophets", value: "major_prophets" },
							{ name: "Minor Prophets", value: "minor_prophets" }
						)
				)
				.addChannelOption((option) =>
					option
						.setName("channel")
						.setDescription(
							"Channel for notifications (default: current channel)"
						)
				),

			new SlashCommandBuilder()
				.setName("remove-reading-plan")
				.setDescription("Remove a reading plan")
				.addStringOption((option) =>
					option
						.setName("name")
						.setDescription("Name of the reading plan to remove")
						.setRequired(true)
						.setAutocomplete(true)
				),

			new SlashCommandBuilder()
				.setName("list-reading-plans")
				.setDescription("List all active reading plans"),

			new SlashCommandBuilder()
				.setName("update-reading-plan")
				.setDescription("Update current chapter for a reading plan")
				.addStringOption((option) =>
					option
						.setName("name")
						.setDescription("Name of the reading plan")
						.setRequired(true)
						.setAutocomplete(true)
				)
				.addIntegerOption((option) =>
					option
						.setName("chapter")
						.setDescription("New current chapter")
						.setRequired(true)
						.setMinValue(1)
				),

			new SlashCommandBuilder()
				.setName("set-notification-time")
				.setDescription("Set the daily notification time (24-hour format)")
				.addIntegerOption((option) =>
					option
						.setName("hour")
						.setDescription("Hour (0-23)")
						.setRequired(true)
						.setMinValue(0)
						.setMaxValue(23)
				)
				.addIntegerOption((option) =>
					option
						.setName("minute")
						.setDescription("Minute (0-59, default: 0)")
						.setMinValue(0)
						.setMaxValue(59)
				),

			new SlashCommandBuilder()
				.setName("today-reading")
				.setDescription("Show today's reading for all plans"),

			new SlashCommandBuilder()
				.setName("bible-books")
				.setDescription("List all available Bible books"),
		];

		// Register commands when bot is ready
		this.client.once("ready", async () => {
			try {
				console.log("Registering slash commands...");
				await this.client.application.commands.set(commands);
				console.log("Slash commands registered successfully");
			} catch (error) {
				console.error("Error registering commands:", error);
			}
		});
	}

	async handleCommand(interaction) {
		const { commandName, guildId } = interaction;

		try {
			switch (commandName) {
				case "add-reading-plan":
					await this.addReadingPlan(interaction);
					break;
				case "add-book-series":
					await this.addBookSeries(interaction);
					break;
				case "remove-reading-plan":
					await this.removeReadingPlan(interaction);
					break;
				case "list-reading-plans":
					await this.listReadingPlans(interaction);
					break;
				case "update-reading-plan":
					await this.updateReadingPlan(interaction);
					break;
				case "set-notification-time":
					await this.setNotificationTime(interaction);
					break;
				case "today-reading":
					await this.showTodayReading(interaction);
					break;
				case "bible-books":
					await this.showBibleBooks(interaction);
					break;
			}
		} catch (error) {
			console.error("Command error:", error);
			const errorMessage = "An error occurred while processing your command.";

			if (interaction.replied || interaction.deferred) {
				await interaction.followUp({ content: errorMessage, ephemeral: true });
			} else {
				await interaction.reply({ content: errorMessage, ephemeral: true });
			}
		}
	}

	async addReadingPlan(interaction) {
		const name = interaction.options.getString("name");
		const booksInput = interaction.options.getString("books");
		const startChapter = interaction.options.getInteger("start-chapter") || 1;
		const channel =
			interaction.options.getChannel("channel") || interaction.channel;

		const guildId = interaction.guildId;

		// Parse books input - split by commas and clean up
		const booksList = booksInput.split(",").map((book) => book.trim());

		// Validate all books
		const invalidBooks = [];
		const validBooks = [];

		for (const book of booksList) {
			if (BIBLE_BOOKS[book]) {
				validBooks.push(book);
			} else {
				invalidBooks.push(book);
			}
		}

		if (invalidBooks.length > 0) {
			await interaction.reply({
				content: `The following books are not valid: ${invalidBooks.join(
					", "
				)}\n\nUse \`/bible-books\` to see all available books.`,
				ephemeral: true,
			});
			return;
		}

		// Validate start chapter for first book
		if (startChapter > BIBLE_BOOKS[validBooks[0]]) {
			await interaction.reply({
				content: `${validBooks[0]} only has ${
					BIBLE_BOOKS[validBooks[0]]
				} chapters. Please choose a starting chapter between 1 and ${
					BIBLE_BOOKS[validBooks[0]]
				}.`,
				ephemeral: true,
			});
			return;
		}

		// Initialize guild data if needed
		if (!this.readingPlans.has(guildId)) {
			this.readingPlans.set(guildId, new Map());
		}

		const guildPlans = this.readingPlans.get(guildId);

		// Check if plan name already exists
		if (guildPlans.has(name)) {
			await interaction.reply({
				content: `A reading plan named "${name}" already exists. Please choose a different name or remove the existing plan first.`,
				ephemeral: true,
			});
			return;
		}

		// Calculate total chapters across all books
		const totalChapters = validBooks.reduce(
			(sum, book) => sum + BIBLE_BOOKS[book],
			0
		);

		// Add the reading plan
		guildPlans.set(name, {
			books: validBooks,
			currentBookIndex: 0,
			currentChapter: startChapter,
			totalChapters,
			channelId: channel.id,
			notificationHour: 9, // Default 9 AM
			notificationMinute: 0,
			createdDate: new Date().toISOString(),
		});

		await this.saveData();

		const embed = new EmbedBuilder()
			.setTitle("📖 Reading Plan Added")
			.setColor(0x4169e1)
			.addFields(
				{ name: "Plan Name", value: name, inline: true },
				{ name: "Books", value: validBooks.join(", "), inline: false },
				{
					name: "Starting Chapter",
					value: `${validBooks[0]} ${startChapter}`,
					inline: true,
				},
				{
					name: "Total Chapters",
					value: totalChapters.toString(),
					inline: true,
				},
				{
					name: "Notification Channel",
					value: `<#${channel.id}>`,
					inline: true,
				},
				{ name: "Notification Time", value: "9:00 AM (default)", inline: true }
			)
			.setFooter({
				text: "Use /set-notification-time to change the notification time",
			});

		await interaction.reply({ embeds: [embed] });
	}

	async addBookSeries(interaction) {
		const name = interaction.options.getString("name");
		const series = interaction.options.getString("series");
		const channel =
			interaction.options.getChannel("channel") || interaction.channel;

		const guildId = interaction.guildId;

		// Get books from predefined series
		const books = BOOK_SERIES[series];
		if (!books) {
			await interaction.reply({
				content: "Invalid book series selected.",
				ephemeral: true,
			});
			return;
		}

		// Initialize guild data if needed
		if (!this.readingPlans.has(guildId)) {
			this.readingPlans.set(guildId, new Map());
		}

		const guildPlans = this.readingPlans.get(guildId);

		// Check if plan name already exists
		if (guildPlans.has(name)) {
			await interaction.reply({
				content: `A reading plan named "${name}" already exists. Please choose a different name or remove the existing plan first.`,
				ephemeral: true,
			});
			return;
		}

		// Calculate total chapters across all books
		const totalChapters = books.reduce(
			(sum, book) => sum + BIBLE_BOOKS[book],
			0
		);

		// Add the reading plan
		guildPlans.set(name, {
			books: books,
			currentBookIndex: 0,
			currentChapter: 1,
			totalChapters,
			channelId: channel.id,
			notificationHour: 9, // Default 9 AM
			notificationMinute: 0,
			createdDate: new Date().toISOString(),
		});

		await this.saveData();

		const seriesNames = {
			new_testament: "New Testament",
			old_testament: "Old Testament",
			pentateuch: "Pentateuch (First 5 books)",
			gospels: "Gospels",
			paul_letters: "Paul's Letters",
			general_epistles: "General Epistles (Non-Pauline)",
			wisdom: "Wisdom Literature",
			major_prophets: "Major Prophets",
			minor_prophets: "Minor Prophets",
		};

		const embed = new EmbedBuilder()
			.setTitle("📚 Book Series Reading Plan Added")
			.setColor(0x4169e1)
			.addFields(
				{ name: "Plan Name", value: name, inline: true },
				{ name: "Series", value: seriesNames[series], inline: true },
				{ name: "Books Count", value: books.length.toString(), inline: true },
				{ name: "First Book", value: `${books[0]} 1`, inline: true },
				{
					name: "Total Chapters",
					value: totalChapters.toString(),
					inline: true,
				},
				{
					name: "Notification Channel",
					value: `<#${channel.id}>`,
					inline: true,
				}
			)
			.setDescription(`**Books in this series:**\n${books.join(", ")}`)
			.setFooter({
				text: "Use /set-notification-time to change the notification time",
			});

		await interaction.reply({ embeds: [embed] });
	}

	async removeReadingPlan(interaction) {
		const name = interaction.options.getString("name");
		const guildId = interaction.guildId;

		if (!this.readingPlans.has(guildId)) {
			await interaction.reply({
				content: "No reading plans found for this server.",
				ephemeral: true,
			});
			return;
		}

		const guildPlans = this.readingPlans.get(guildId);

		if (!guildPlans.has(name)) {
			await interaction.reply({
				content: `Reading plan "${name}" not found.`,
				ephemeral: true,
			});
			return;
		}

		guildPlans.delete(name);
		await this.saveData();

		await interaction.reply({
			content: `📖 Reading plan "${name}" has been removed.`,
			ephemeral: true,
		});
	}

	async listReadingPlans(interaction) {
		const guildId = interaction.guildId;

		if (
			!this.readingPlans.has(guildId) ||
			this.readingPlans.get(guildId).size === 0
		) {
			await interaction.reply({
				content:
					"No reading plans found for this server. Use `/add-reading-plan` to create one!",
				ephemeral: true,
			});
			return;
		}

		const guildPlans = this.readingPlans.get(guildId);
		const embed = new EmbedBuilder()
			.setTitle("📚 Active Reading Plans")
			.setColor(0x4169e1);

		for (const [name, plan] of guildPlans.entries()) {
			const currentBook = plan.books
				? plan.books[plan.currentBookIndex]
				: plan.book;
			const totalChapters = plan.totalChapters;

			// Calculate current position across all books
			let currentPosition = 0;
			if (plan.books) {
				// Multi-book plan
				for (let i = 0; i < plan.currentBookIndex; i++) {
					currentPosition += BIBLE_BOOKS[plan.books[i]];
				}
				currentPosition += plan.currentChapter;
			} else {
				// Single book plan (legacy)
				currentPosition = plan.currentChapter;
			}

			const progress = `${currentPosition}/${totalChapters}`;
			const percentage = Math.round((currentPosition / totalChapters) * 100);
			const channel = `<#${plan.channelId}>`;
			const time = `${plan.notificationHour
				.toString()
				.padStart(2, "0")}:${plan.notificationMinute
				.toString()
				.padStart(2, "0")}`;

			const booksList = plan.books ? plan.books.join(", ") : plan.book;
			const currentReading = plan.books
				? `${currentBook} ${plan.currentChapter}`
				: `${plan.book} ${plan.currentChapter}`;

			embed.addFields({
				name: `${name}`,
				value: `**Current:** ${currentReading}\n**Books:** ${booksList}\n**Progress:** ${progress} (${percentage}%)\n**Channel:** ${channel}\n**Time:** ${time}`,
				inline: true,
			});
		}

		await interaction.reply({ embeds: [embed] });
	}

	async updateReadingPlan(interaction) {
		const name = interaction.options.getString("name");
		const chapter = interaction.options.getInteger("chapter");
		const guildId = interaction.guildId;

		if (!this.readingPlans.has(guildId)) {
			await interaction.reply({
				content: "No reading plans found for this server.",
				ephemeral: true,
			});
			return;
		}

		const guildPlans = this.readingPlans.get(guildId);
		const plan = guildPlans.get(name);

		if (!plan) {
			await interaction.reply({
				content: `Reading plan "${name}" not found.`,
				ephemeral: true,
			});
			return;
		}

		const currentBook = plan.books
			? plan.books[plan.currentBookIndex]
			: plan.book;
		const maxChapter = BIBLE_BOOKS[currentBook];

		if (chapter > maxChapter) {
			await interaction.reply({
				content: `${currentBook} only has ${maxChapter} chapters. Please choose a chapter between 1 and ${maxChapter}.`,
				ephemeral: true,
			});
			return;
		}

		plan.currentChapter = chapter;
		await this.saveData();

		await interaction.reply({
			content: `📖 Updated "${name}" to chapter ${chapter} of ${currentBook}.`,
			ephemeral: true,
		});
	}

	async setNotificationTime(interaction) {
		const hour = interaction.options.getInteger("hour");
		const minute = interaction.options.getInteger("minute") || 0;
		const guildId = interaction.guildId;

		if (
			!this.readingPlans.has(guildId) ||
			this.readingPlans.get(guildId).size === 0
		) {
			await interaction.reply({
				content:
					"No reading plans found. Create a reading plan first with `/add-reading-plan`.",
				ephemeral: true,
			});
			return;
		}

		// Update notification time for all plans in this guild
		const guildPlans = this.readingPlans.get(guildId);
		for (const plan of guildPlans.values()) {
			plan.notificationHour = hour;
			plan.notificationMinute = minute;
		}

		await this.saveData();

		const timeString = `${hour.toString().padStart(2, "0")}:${minute
			.toString()
			.padStart(2, "0")}`;
		await interaction.reply({
			content: `🕐 Notification time set to ${timeString} for all reading plans in this server.`,
		});
	}

	async showTodayReading(interaction) {
		const guildId = interaction.guildId;

		if (
			!this.readingPlans.has(guildId) ||
			this.readingPlans.get(guildId).size === 0
		) {
			await interaction.reply({
				content: "No reading plans found for this server.",
				ephemeral: true,
			});
			return;
		}

		const guildPlans = this.readingPlans.get(guildId);
		const embed = new EmbedBuilder()
			.setTitle("📖 Today's Bible Reading")
			.setColor(0x4169e1)
			.setTimestamp();

		for (const [name, plan] of guildPlans.entries()) {
			const currentBook = plan.books
				? plan.books[plan.currentBookIndex]
				: plan.book;
			const isCompleted = plan.books
				? plan.currentBookIndex >= plan.books.length
				: plan.currentChapter > BIBLE_BOOKS[plan.book];

			if (!isCompleted) {
				embed.addFields({
					name: `${name}`,
					value: `${currentBook} ${plan.currentChapter}`,
					inline: true,
				});
			} else {
				const completedBooks = plan.books ? plan.books.join(", ") : plan.book;
				embed.addFields({
					name: `${name}`,
					value: `✅ Completed: ${completedBooks}`,
					inline: true,
				});
			}
		}

		await interaction.reply({ embeds: [embed] });
	}

	async showBibleBooks(interaction) {
		const otBooks = Object.keys(BIBLE_BOOKS).slice(0, 39);
		const ntBooks = Object.keys(BIBLE_BOOKS).slice(39);

		const embed = new EmbedBuilder()
			.setTitle("📚 Available Bible Books")
			.setColor(0x4169e1)
			.addFields(
				{
					name: "Old Testament",
					value: otBooks.join(", "),
					inline: false,
				},
				{
					name: "New Testament",
					value: ntBooks.join(", "),
					inline: false,
				}
			)
			.setFooter({ text: "Use these exact names when creating reading plans" });

		await interaction.reply({ embeds: [embed], ephemeral: true });
	}

	startDailyNotifications() {
		// Check every minute for notifications to send
		cron.schedule("* * * * *", async () => {
			// Get current time in Eastern Time
			const now = new Date();
			const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
			const currentHour = easternTime.getHours();
			const currentMinute = easternTime.getMinutes();

			for (const [guildId, guildPlans] of this.readingPlans.entries()) {
				for (const [planName, plan] of guildPlans.entries()) {
					if (
						plan.notificationHour === currentHour &&
						plan.notificationMinute === currentMinute
					) {
						await this.sendDailyNotification(guildId, planName, plan);
					}
				}
			}
		});

		console.log("Daily notification scheduler started");
	}

	async sendDailyNotification(guildId, planName, plan) {
		try {
			const channel = await this.client.channels.fetch(plan.channelId);
			if (!channel) return;

			// Handle multi-book plans
			if (plan.books) {
				// Check if we've completed all books
				if (plan.currentBookIndex >= plan.books.length) {
					// Send completion message only once
					if (plan.currentBookIndex === plan.books.length) {
						const embed = new EmbedBuilder()
							.setTitle("🎉 Reading Plan Completed!")
							.setColor(0x00ff00)
							.setDescription(
								`Congratulations! You have completed all books in the "${planName}" reading plan:\n\n**${plan.books.join(
									", "
								)}**`
							)
							.setFooter({
								text: "Well done! Consider starting a new reading plan.",
							})
							.setTimestamp();

						await channel.send({ embeds: [embed] });

						// Mark as notified
						plan.currentBookIndex++;
						await this.saveData();
					}
					return;
				}

				const currentBook = plan.books[plan.currentBookIndex];
				const maxChapter = BIBLE_BOOKS[currentBook];

				if (plan.currentChapter <= maxChapter) {
					const embed = new EmbedBuilder()
						.setTitle("📖 Daily Bible Reading")
						.setColor(0x4169e1)
						.setDescription(
							`**${planName}**\n${currentBook} ${plan.currentChapter}`
						)
						.setFooter({ text: "Happy reading! 🙏" })
						.setTimestamp();

					await channel.send({ embeds: [embed] });

					// Advance to next chapter
					plan.currentChapter++;

					// If we've finished this book, move to the next one
					if (plan.currentChapter > maxChapter) {
						plan.currentBookIndex++;
						plan.currentChapter = 1;

						// Send book completion message if there are more books
						if (plan.currentBookIndex < plan.books.length) {
							const completionEmbed = new EmbedBuilder()
								.setTitle("📚 Book Completed!")
								.setColor(0x00aa00)
								.setDescription(
									`Great job! You've finished reading **${currentBook}**.\n\nNext up: **${
										plan.books[plan.currentBookIndex]
									}**`
								)
								.setFooter({ text: "Keep up the great work!" })
								.setTimestamp();

							setTimeout(() => {
								channel.send({ embeds: [completionEmbed] });
							}, 1000);
						}
					}

					await this.saveData();
				}
			} else {
				// Handle single book plans (legacy support)
				if (plan.currentChapter <= BIBLE_BOOKS[plan.book]) {
					const embed = new EmbedBuilder()
						.setTitle("📖 Daily Bible Reading")
						.setColor(0x4169e1)
						.setDescription(
							`**${planName}**\n${plan.book} ${plan.currentChapter}`
						)
						.setFooter({ text: "Happy reading! 🙏" })
						.setTimestamp();

					await channel.send({ embeds: [embed] });

					// Advance to next chapter
					plan.currentChapter++;
					await this.saveData();
				} else if (plan.currentChapter === BIBLE_BOOKS[plan.book] + 1) {
					// Send completion message only once
					const embed = new EmbedBuilder()
						.setTitle("🎉 Reading Plan Completed!")
						.setColor(0x00ff00)
						.setDescription(
							`Congratulations! You have completed reading **${plan.book}** as part of the "${planName}" reading plan.`
						)
						.setFooter({
							text: "Well done! Consider starting a new reading plan.",
						})
						.setTimestamp();

					await channel.send({ embeds: [embed] });

					// Mark as notified so we don't send this again
					plan.currentChapter++;
					await this.saveData();
				}
			}
		} catch (error) {
			console.error(
				`Error sending notification for ${planName} in guild ${guildId}:`,
				error
			);
		}
	}

	// Handle autocomplete for command options
	async handleAutocomplete(interaction) {
		const { commandName, options } = interaction;
		const focusedOption = options.getFocused(true);

		if (commandName === "add-reading-plan" && focusedOption.name === "book") {
			const filtered = Object.keys(BIBLE_BOOKS)
				.filter((book) =>
					book.toLowerCase().includes(focusedOption.value.toLowerCase())
				)
				.slice(0, 25);

			await interaction.respond(
				filtered.map((book) => ({ name: book, value: book }))
			);
		} else if (
			["remove-reading-plan", "update-reading-plan"].includes(commandName) &&
			focusedOption.name === "name"
		) {
			const guildId = interaction.guildId;
			if (this.readingPlans.has(guildId)) {
				const planNames = Array.from(this.readingPlans.get(guildId).keys())
					.filter((name) =>
						name.toLowerCase().includes(focusedOption.value.toLowerCase())
					)
					.slice(0, 25);

				await interaction.respond(
					planNames.map((name) => ({ name, value: name }))
				);
			} else {
				await interaction.respond([]);
			}
		}
	}

	async start(token) {
		// Handle autocomplete interactions
		this.client.on("interactionCreate", async (interaction) => {
			if (interaction.isAutocomplete()) {
				await this.handleAutocomplete(interaction);
			}
		});

		await this.client.login(token);
	}
}

// Usage
const bot = new BibleReadingBot();

// Replace 'YOUR_BOT_TOKEN' with your actual bot token
bot.start(process.env.DISCORD_TOKEN).catch(console.error);

module.exports = BibleReadingBot;
module.exports.BIBLE_BOOKS = BIBLE_BOOKS;
module.exports.BOOK_SERIES = BOOK_SERIES;
