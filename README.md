# 📖 Discord Bible Reading Bot

A configurable Discord bot that sends daily Bible reading notifications to help you stay consistent with your Bible study. Supports multiple concurrent reading plans, book series, and automatic progress tracking.

## ✨ Features

- **📚 Multiple Reading Plans**: Run several reading plans simultaneously (e.g., Psalms + New Testament)
- **🔄 Sequential Book Reading**: Automatically progress through multiple books in order
- **⏰ Customizable Notifications**: Set your preferred daily notification time
- **📊 Progress Tracking**: Monitor your reading progress with chapter counts and percentages
- **🎯 Predefined Series**: Quick setup with popular book collections (Gospels, Paul's Letters, etc.)
- **💾 Persistent Storage**: Saves your progress between bot restarts
- **🎉 Milestone Celebrations**: Get notified when you complete books or entire series
- **⚡ Slash Commands**: Modern Discord slash command interface

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ installed
- A Discord account and server
- Basic familiarity with Discord bots

### Installation

1. **Clone and setup the project:**
```bash
git clone <your-repo-url>
cd bible-reading-bot
npm install
```

2. **Create a Discord Application:**
   - Go to [Discord Developer Portal](https://discord.com/developers/applications)
   - Create a new application
   - Go to "Bot" section and create a bot
   - Copy the bot token

3. **Configure the bot:**
   - Replace `'YOUR_BOT_TOKEN'` in the code with your actual bot token
   - Or use environment variable: `process.env.DISCORD_TOKEN`

4. **Invite bot to your server:**
   - In Discord Developer Portal, go to OAuth2 → URL Generator
   - Select scopes: `bot`, `applications.commands`
   - Select permissions: `Send Messages`, `Use Slash Commands`, `Embed Links`
   - Use the generated URL to invite the bot

5. **Run tests (optional but recommended):**
```bash
npm test
```

6. **Start the bot:**
```bash
npm start
```

## 🎯 Usage Examples

### Create a Single Book Plan
```
/add-reading-plan name:Daily Psalms books:Psalms
```

### Create a Multi-Book Plan
```
/add-reading-plan name:NT Letters books:Romans,1 Corinthians,2 Corinthians,Galatians
```

### Use Predefined Series
```
/add-book-series name:Gospel Study series:gospels
/add-book-series name:Paul's Letters series:paul_letters
```

### Complete NT Letters Study (143 chapters)
```
/add-reading-plan name:NT Letters Study books:Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation
```

### Set Notification Time
```
/set-notification-time hour:8 minute:30
```

## 📋 Available Commands

| Command | Description |
|---------|-------------|
| `/add-reading-plan` | Create a new reading plan with custom book list |
| `/add-book-series` | Create a reading plan using predefined book series |
| `/remove-reading-plan` | Remove an existing reading plan |
| `/list-reading-plans` | View all active plans and their progress |
| `/update-reading-plan` | Manually adjust the current chapter |
| `/set-notification-time` | Set daily notification time (24-hour format) |
| `/today-reading` | Show today's reading for all active plans |
| `/bible-books` | List all available Bible books |

## 📚 Predefined Book Series

| Series | Books Included | Total Chapters |
|--------|----------------|----------------|
| **New Testament** | All 27 NT books | 260 chapters |
| **Old Testament** | All 39 OT books | 929 chapters |
| **Gospels** | Matthew, Mark, Luke, John | 89 chapters |
| **Paul's Letters** | Romans through Philemon | 87 chapters |
| **General Epistles** | Hebrews through Jude | 34 chapters |
| **Pentateuch** | Genesis through Deuteronomy | 187 chapters |
| **Wisdom Literature** | Job, Psalms, Proverbs, Ecclesiastes, Song of Solomon | 243 chapters |
| **Major Prophets** | Isaiah, Jeremiah, Lamentations, Ezekiel, Daniel | 183 chapters |
| **Minor Prophets** | Hosea through Malachi | 67 chapters |

## 🧪 Testing & Quality Assurance

This project includes comprehensive unit tests to ensure reliability before deployment.

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode (re-runs on file changes)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Test Coverage

The test suite covers:
- ✅ Bot initialization and configuration
- ✅ Data loading and saving
- ✅ Eastern Time handling (EST/EDT transitions)
- ✅ Bible book and chapter validation
- ✅ Reading plan progress calculation
- ✅ Notification scheduling logic
- ✅ Book series validation
- ✅ Error handling and edge cases

### Pre-Deployment Safety

**Important:** Tests run automatically before starting the bot due to the `prestart` script.

```bash
# This runs tests first, then starts the bot if tests pass
npm start
```

If tests fail, the bot won't start, preventing deployment of broken code.

### Manual Testing Checklist

Before deploying to production:

- [ ] Bot appears online in Discord
- [ ] All slash commands register correctly  
- [ ] Can create, list, and remove reading plans
- [ ] Notification time setting works
- [ ] Data persists after bot restart
- [ ] Eastern Time conversion is accurate

## 🔧 Configuration

### Environment Variables

- `DISCORD_TOKEN`: Your Discord bot token (required)

### Data Storage

The bot automatically saves reading progress to `bible_reading_data.json`. This file contains:
- Active reading plans per server
- Current progress for each plan
- Notification settings
- Plan creation dates

## 🚀 Deployment

### Railway (Recommended)

1. **Prepare for deployment:**
```bash
# Make sure you're using environment variables
# Replace direct token usage with: process.env.DISCORD_TOKEN
```

2. **Deploy to Railway:**
   - Connect your GitHub repository to Railway
   - Add `DISCORD_TOKEN` environment variable
   - Railway will automatically deploy

### Other Platforms

The bot can be deployed on any Node.js hosting platform:
- **Heroku**: Add `Procfile` with `web: node index.js`
- **DigitalOcean**: Use PM2 for process management
- **AWS/Google Cloud**: Deploy as a container or serverless function

## 📖 How It Works

### Multi-Book Reading Plans

When you create a plan with multiple books:

1. **Sequential Reading**: Reads one chapter per day through books in order
2. **Automatic Progression**: Moves to the next book when current book is finished
3. **Progress Tracking**: Tracks progress across all books in the series
4. **Milestone Notifications**: Celebrates completion of individual books and entire series

### Example Timeline

For the complete NT Letters study (143 chapters):
- **Start**: Romans 1
- **Day 16**: Romans 16 (Paul's first letter completed)
- **Day 17**: 1 Corinthians 1 (automatically moves to next book)
- **Day 87**: Philemon 1 (Paul's letters completed - celebration message!)
- **Day 88**: Hebrews 1 (General Epistles begin)
- **Day 121**: Jude 1 (General Epistles completed - celebration message!)
- **Day 122**: Revelation 1 (Final book begins)
- **Day 143**: Revelation 22 (Complete study finished! 🎉)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Support

- Create an issue for bug reports or feature requests
- Join our Discord server for support and discussion
- Star the repository if you find it helpful!

## 🔮 Roadmap

- [ ] Reading plan templates (chronological, thematic)
- [ ] Progress statistics and charts
- [ ] Multiple notification channels per plan
- [ ] Reading streaks and achievements
- [ ] Integration with Bible APIs for verse content
- [ ] Group reading challenges
- [ ] Custom reading schedules (skip weekends, etc.)

---

**Happy Reading! 📖✨**

*"Your word is a lamp for my feet, a light on my path." - Psalm 119:105*
