import { describe, expect, it } from 'vitest';
import { candidateStatuses, DEFAULT_DEMO_PASSWORD, DEFAULT_DEMO_USERNAME, errorCodes } from './index';

describe('shared contracts', () => {
  it('keeps the documented default demo account stable', () => {
    expect(DEFAULT_DEMO_USERNAME).toBe('daiyingheng');
    expect(DEFAULT_DEMO_PASSWORD).toBe('daiyingheng');
  });

  it('exports the required candidate workflow statuses', () => {
    expect(candidateStatuses).toEqual([
      'pending',
      'screen_passed',
      'interviewing',
      'hired',
      'rejected',
    ]);
  });

  it('includes public error codes for AI and configuration failures', () => {
    expect(errorCodes).toContain('AI_SERVICE_UNAVAILABLE');
    expect(errorCodes).toContain('CONFIGURATION_ERROR');
  });
});
