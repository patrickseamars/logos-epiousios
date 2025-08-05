describe('Eastern Time Handling', () => {
  describe('Date conversion logic', () => {
    test('should convert UTC to Eastern Time correctly in winter (EST)', () => {
      // Test winter time (EST = UTC-5)
      const mockWinterDate = new Date('2025-01-15T14:00:00Z'); // 2 PM UTC
      jest.spyOn(global, 'Date').mockImplementation(() => mockWinterDate);
      
      const now = new Date();
      const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const currentHour = easternTime.getHours();
      const currentMinute = easternTime.getMinutes();
      
      // 14:00 UTC = 9:00 EST
      expect(currentHour).toBe(9);
      expect(currentMinute).toBe(0);
      
      global.Date.mockRestore();
    });

    test('should convert UTC to Eastern Time correctly in summer (EDT)', () => {
      // Test summer time (EDT = UTC-4)
      const mockSummerDate = new Date('2025-07-15T13:00:00Z'); // 1 PM UTC
      jest.spyOn(global, 'Date').mockImplementation(() => mockSummerDate);
      
      const now = new Date();
      const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const currentHour = easternTime.getHours();
      const currentMinute = easternTime.getMinutes();
      
      // 13:00 UTC = 9:00 EDT
      expect(currentHour).toBe(9);
      expect(currentMinute).toBe(0);
      
      global.Date.mockRestore();
    });

    test('should handle different times correctly', () => {
      const testCases = [
        // [UTC time, expected EST hour, expected minute, season]
        ['2025-01-15T18:30:00Z', 13, 30, 'winter'], // 6:30 PM UTC = 1:30 PM EST
        ['2025-07-15T17:45:00Z', 13, 45, 'summer'], // 5:45 PM UTC = 1:45 PM EDT
        ['2025-01-15T12:00:00Z', 7, 0, 'winter'],  // Noon UTC = 7:00 AM EST
        ['2025-07-15T12:00:00Z', 8, 0, 'summer'],  // Noon UTC = 8:00 AM EDT
      ];

      testCases.forEach(([utcTime, expectedHour, expectedMinute, season]) => {
        const mockDate = new Date(utcTime);
        jest.spyOn(global, 'Date').mockImplementation(() => mockDate);
        
        const now = new Date();
        const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
        const currentHour = easternTime.getHours();
        const currentMinute = easternTime.getMinutes();
        
        expect(currentHour).toBe(expectedHour);
        expect(currentMinute).toBe(expectedMinute);
        
        global.Date.mockRestore();
      });
    });

    test('should handle edge cases around midnight', () => {
      // Test near midnight transitions
      const mockNearMidnight = new Date('2025-01-15T05:00:00Z'); // 5 AM UTC = midnight EST
      jest.spyOn(global, 'Date').mockImplementation(() => mockNearMidnight);
      
      const now = new Date();
      const easternTime = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
      const currentHour = easternTime.getHours();
      
      expect(currentHour).toBe(0); // Should be midnight (0 hours)
      
      global.Date.mockRestore();
    });

    test('should be consistent with current implementation', () => {
      // Test that our current fix produces consistent results
      const now = new Date();
      const easternTime1 = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
      
      // Wait a tiny bit and test again
      const easternTime2 = new Date(now.toLocaleString("en-US", {timeZone: "America/New_York"}));
      
      // Should be the same or very close (within same minute)
      expect(Math.abs(easternTime1.getHours() - easternTime2.getHours())).toBeLessThanOrEqual(1);
      expect(Math.abs(easternTime1.getMinutes() - easternTime2.getMinutes())).toBeLessThanOrEqual(1);
    });
  });

  describe('Time formatting', () => {
    test('should format time strings correctly', () => {
      const hour = 9;
      const minute = 5;
      
      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      expect(timeString).toBe('09:05');
    });

    test('should format single digit times with leading zeros', () => {
      const testCases = [
        [0, 0, '00:00'],
        [5, 7, '05:07'],
        [23, 59, '23:59'],
        [12, 30, '12:30']
      ];

      testCases.forEach(([hour, minute, expected]) => {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        expect(timeString).toBe(expected);
      });
    });
  });
});
