import fetchMock from 'jest-fetch-mock';

import { getImageUrl, uploadFile } from '../fileApi';

jest.mock('@/utils/Env', () => ({
  getEnv: () => ({
    FILE_API_BASE_URL: 'https://files.example',
  }),
}));

describe('fileApi', () => {
  beforeEach(() => {
    fetchMock.resetMocks();
  });

  it('uploads a file and returns the returned file ID', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ fid: 'fid-123' }));
    const file = new File(['hello'], 'video.mp4', { type: 'video/mp4' });

    const fid = await uploadFile('videos', file);

    expect(fid).toBe('fid-123');
    expect(fetchMock.mock.calls[0][0]).toBe('https://files.example/videos');
    expect(fetchMock.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    );
  });

  it('throws the server detail message when an upload fails with JSON error details', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ detail: 'File too large' }), { status: 413 });
    const file = new File(['data'], 'thumb.png', { type: 'image/png' });

    await expect(uploadFile('images', file)).rejects.toThrow('File too large');
  });

  it('falls back to a status-based error message when the upload error body is not JSON', async () => {
    fetchMock.mockResponseOnce('Bad Gateway', { status: 502 });
    const file = new File(['data'], 'thumb.png', { type: 'image/png' });

    await expect(uploadFile('images', file)).rejects.toThrow('Upload failed (502)');
  });

  it('falls back to a status-based error message when JSON error has no detail field', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({ error: 'nope' }), { status: 400 });
    const file = new File(['data'], 'thumb.png', { type: 'image/png' });

    await expect(uploadFile('images', file)).rejects.toThrow('Upload failed (400)');
  });

  it('throws when the upload server responds without a file ID', async () => {
    fetchMock.mockResponseOnce(JSON.stringify({}));
    const file = new File(['data'], 'thumb.png', { type: 'image/png' });

    await expect(uploadFile('images', file)).rejects.toThrow('The upload server did not return a file ID.');
  });

  it('builds encoded image URLs and returns undefined for empty file IDs', () => {
    expect(getImageUrl()).toBeUndefined();
    expect(getImageUrl(null)).toBeUndefined();
    expect(getImageUrl('folder/img 1.png')).toBe('https://files.example/images/folder%2Fimg%201.png');
  });
});
