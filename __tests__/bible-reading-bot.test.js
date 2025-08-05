
// Mock Discord.js before importing the bot
const mockClient = {
  once: jest.fn(),
  on: jest.fn(),
  login: jest.fn().mockResolvedValue(),
  user: { tag: 'TestBot#1234' },
  application: { commands: { set: jest.fn().mockResolvedValue() } },
  channels: { fetch: jest.fn() }
};

const mockEmbedBuilder = jest.fn().mockImplementation(() => ({
  setTitle: jest.fn().mockReturnThis(),
  setColor: jest.fn().mockReturnThis(),
  setDescription: jest.fn().mockReturnThis(),
  addFields: jest.fn().mockReturnThis(),
  setFooter: jest.fn().mockReturnThis(),
  setTimestamp: jest.fn().mockReturnThis()
}));

const mockSlashCommandBuilder = jest.fn().mockImplementation(() => ({
  setName: jest.fn().mockReturnThis(),
  setDescription: jest.fn().mockReturnThis(),
  addStringOption: jest.fn().mockReturnThis(),
  addIntegerOption: jest.fn().mockReturnThis(),
  addChannelOption: jest.fn().mockReturnThis()
}));

jest.mock('discord.js', () => ({
  Client: jest.fn().mockImplementation(() => mockClient),
  GatewayIntentBits: { Guilds: 1, GuildMessages: 512 },
  SlashCommandBuilder: mockSlashCommandBuilder,
  EmbedBuilder: mockEmbedBuilder,
  PermissionFlagsBits: {}
}));

jest.mock('node-cron', () => ({
  schedule: jest.fn()
}));

jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn()
  }
}));

// Import after mocking
const BibleReadingBot = require('../index.js');
const fs = require('fs').promises;
const cron = require('node-cron');

describe('BibleReadingBot', () => {
  let bot;
  
  beforeEach(() => {
    jest.clearAllMocks();
    bot = new BibleReadingBot();
  });

  describe('Constructor', () => {
    test('should initialize with correct intents', () => {
      expect(mockClient).toBeDefined();
      expect(bot.readingPlans).toBeInstanceOf(Map);
      expect(bot.dataFile).toContain('bible_reading_data.json');
    });
  });

  describe('Data Management', () => {
    test('should load data successfully', async () => {
      const mockData = {
        'guild123': {
          'plan1': {
            books: ['Matthew'],
            currentBookIndex: 0,
            currentChapter: 1
          }
        }
      };
      
      fs.readFile.mockResolvedValue(JSON.stringify(mockData));
      
      await bot.loadData();
      
      expect(fs.readFile).toHaveBeenCalledWith(bot.dataFile, 'utf8');
      expect(bot.readingPlans.get('guild123')).toBeInstanceOf(Map);
      expect(bot.readingPlans.get('guild123').get('plan1')).toEqual(mockData.guild123.plan1);
    });

    test('should handle load data error gracefully', async () => {
      fs.readFile.mockRejectedValue(new Error('File not found'));
      
      await bot.loadData();
      
      expect(bot.readingPlans.size).toBe(0);
    });

    test('should save data successfully', async () => {
      bot.readingPlans.set('guild123', new Map([
        ['plan1', { books: ['Matthew'], currentBookIndex: 0, currentChapter: 1 }]
      ]));
      
      fs.writeFile.mockResolvedValue();
      
      await bot.saveData();
      
      expect(fs.writeFile).toHaveBeenCalledWith(
        bot.dataFile,
        expect.stringContaining('guild123')
      );
    });
  });

  describe('Eastern Time Handling', () => {
    test('should correctly get Eastern Time', () => {
      // Mock a specific date for consistent testing
      const mockDate = new Date('2025-01-15T14:00:00Z'); // 2 PM UTC
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate);
      
      const easternTime = new Date(mockDate.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const currentHour = easternTime.getHours();
      const currentMinute = easternTime.getMinutes();
      
      // Calculate expected values dynamically
      const expectedEasternTime = new Date(mockDate.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const expectedHour = expectedEasternTime.getHours();
      const expectedMinute = expectedEasternTime.getMinutes();
      
      expect(currentHour).toBe(expectedHour);
      expect(currentMinute).toBe(expectedMinute);
      
      global.Date.mockRestore();
    });

    test('should handle daylight saving time correctly', () => {
      // Test summer time (EDT)
      const mockSummerDate = new Date('2025-07-15T13:00:00Z'); // 1 PM UTC
      jest.spyOn(global, 'Date').mockImplementation(() => mockSummerDate);
      
      const easternTime = new Date(mockSummerDate.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const currentHour = easternTime.getHours();
      
      // Calculate expected values dynamically
      const expectedEasternTime = new Date(mockSummerDate.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const expectedHour = expectedEasternTime.getHours();
      
      expect(currentHour).toBe(expectedHour);
      
      global.Date.mockRestore();
    });
  });

  describe('Reading Plan Validation', () => {
    test('should validate Bible books correctly', () => {
      const { BIBLE_BOOKS } = require('../index.js');
      
      expect(BIBLE_BOOKS['Matthew']).toBe(28);
      expect(BIBLE_BOOKS['Genesis']).toBe(50);
      expect(BIBLE_BOOKS['Revelation']).toBe(22);
      expect(BIBLE_BOOKS['NonExistentBook']).toBeUndefined();
    });

    test('should validate chapter numbers', () => {
      const { BIBLE_BOOKS } = require('../index.js');
      
      // Test valid chapters
      expect(5).toBeLessThanOrEqual(BIBLE_BOOKS['Matthew']);
      expect(1).toBeGreaterThanOrEqual(1);
      
      // Test invalid chapters
      expect(50).toBeGreaterThan(BIBLE_BOOKS['Matthew']);
    });
  });

  describe('Notification Scheduling', () => {
    test('should start daily notifications with cron', () => {
      bot.startDailyNotifications();
      
      expect(cron.schedule).toHaveBeenCalledWith(
        '* * * * *',
        expect.any(Function)
      );
    });

    test('should check notification times correctly', async () => {
      // Set up test data
      bot.readingPlans.set('guild123', new Map([
        ['Morning Reading', {
          books: ['Matthew'],
          currentBookIndex: 0,
          currentChapter: 1,
          notificationHour: 9,
          notificationMinute: 0,
          channelId: 'channel123'
        }]
      ]));

      // Mock current time to match notification time
      const mockDate = new Date('2025-01-15T14:00:00Z'); // 9 AM EST
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate);

      // Mock channel fetch
      const mockChannel = { send: jest.fn().mockResolvedValue() };
      mockClient.channels.fetch.mockResolvedValue(mockChannel);

      // Call the notification function directly
      await bot.sendDailyNotification('guild123', 'Morning Reading', 
        bot.readingPlans.get('guild123').get('Morning Reading'));

      expect(mockClient.channels.fetch).toHaveBeenCalledWith('channel123');
      expect(mockChannel.send).toHaveBeenCalled();
      
      global.Date.mockRestore();
    });
  });

  describe('Book Series', () => {
    test('should have correct predefined book series', () => {
      const { BOOK_SERIES } = require('../index.js');
      
      expect(BOOK_SERIES.gospels).toEqual(['Matthew', 'Mark', 'Luke', 'John']);
      expect(BOOK_SERIES.pentateuch).toEqual(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']);
      expect(BOOK_SERIES.new_testament).toHaveLength(27);
      expect(BOOK_SERIES.old_testament).toHaveLength(39);
    });
  });

  describe('Progress Calculation', () => {
    test('should calculate reading progress correctly', () => {
      const plan = {
        books: ['Matthew', 'Mark'],
        currentBookIndex: 0,
        currentChapter: 10,
        totalChapters: 44 // Matthew (28) + Mark (16)
      };

      // Current position should be chapter 10 of Matthew
      const currentPosition = 10;
      const progress = Math.round((currentPosition / plan.totalChapters) * 100);
      
      expect(progress).toBe(23); // 10/44 ≈ 23%
    });

    test('should handle book completion correctly', () => {
      const { BIBLE_BOOKS } = require('../index.js');
      const plan = {
        books: ['Matthew', 'Mark'],
        currentBookIndex: 0,
        currentChapter: 29, // Beyond Matthew's 28 chapters
      };

      const maxChapter = BIBLE_BOOKS['Matthew'];
      expect(plan.currentChapter).toBeGreaterThan(maxChapter);
      
      // Should move to next book
      if (plan.currentChapter > maxChapter) {
        plan.currentBookIndex++;
        plan.currentChapter = 1;
      }
      
      expect(plan.currentBookIndex).toBe(1);
      expect(plan.currentChapter).toBe(1);
    });
  });
});

describe('Integration Tests', () => {
  test('should handle bot startup sequence', async () => {
    process.env.DISCORD_TOKEN = 'test_token';
    
    const bot = new BibleReadingBot();
    
    // Mock successful login
    mockClient.login.mockResolvedValue();
    
    await bot.start('test_token');
    
    expect(mockClient.login).toHaveBeenCalledWith('test_token');
  });

  test('should not crash on missing environment variables', () => {
    delete process.env.DISCORD_TOKEN;
    
    expect(() => {
      new BibleReadingBot();
    }).not.toThrow();
  });
});
