import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isAllowedRecordingFile, resolveAudioMime } from './callRecording.js';

describe('isAllowedRecordingFile', () => {
  it('allows mpeg/mpg video/mpeg', () => {
    assert.equal(
      isAllowedRecordingFile({ name: 'ref.mpeg', type: 'video/mpeg' }),
      true
    );
    assert.equal(
      isAllowedRecordingFile({ name: 'ref.mpg', type: 'video/mpeg' }),
      true
    );
  });

  it('allows common audio and phone containers', () => {
    assert.equal(isAllowedRecordingFile({ name: 'a.mp3', type: 'audio/mpeg' }), true);
    assert.equal(isAllowedRecordingFile({ name: 'a.m4a', type: 'audio/mp4' }), true);
    assert.equal(isAllowedRecordingFile({ name: 'a.amr', type: 'audio/amr' }), true);
    assert.equal(isAllowedRecordingFile({ name: 'a.mov', type: 'video/quicktime' }), true);
  });

  it('rejects exe and pdf', () => {
    assert.equal(
      isAllowedRecordingFile({ name: 'x.exe', type: 'application/octet-stream' }),
      false
    );
    assert.equal(
      isAllowedRecordingFile({ name: 'x.pdf', type: 'application/pdf' }),
      false
    );
  });
});

describe('resolveAudioMime', () => {
  it('maps mpeg extension to video/mpeg', () => {
    assert.equal(resolveAudioMime('call.mpeg', ''), 'video/mpeg');
    assert.equal(resolveAudioMime('call.mpg', 'video/mpeg'), 'video/mpeg');
  });
});
