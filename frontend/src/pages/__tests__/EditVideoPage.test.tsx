import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { $api } from '@/lib/api';
import { EditVideoPage } from '../EditVideoPage';

const mockNavigate = jest.fn();

jest.mock('react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  useParams: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  $api: {
    useQuery: jest.fn(),
    useMutation: jest.fn(),
  },
}));

jest.mock('@/lib/fileApi', () => ({
  getImageUrl: (fid?: string | null) => (fid ? `https://files.example/images/${fid}` : undefined),
}));

const useParamsMock = useParams as jest.Mock;
const useQueryMock = $api.useQuery as jest.Mock;
const useMutationMock = $api.useMutation as jest.Mock;

describe('EditVideoPage', () => {
  let queryClient: QueryClient;
  let editMutateAsync: jest.Mock;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    editMutateAsync = jest.fn().mockResolvedValue({});
    mockNavigate.mockReset();
    useParamsMock.mockReturnValue({ videoId: 'vid-123' });

    useMutationMock.mockReturnValue({
      mutateAsync: editMutateAsync,
      isPending: false,
    });
  });

  afterEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
  });

  function renderPage() {
    return render(
      <QueryClientProvider client={queryClient}>
        <EditVideoPage />
      </QueryClientProvider>
    );
  }

  it('loads the video, submits updated title and description, and navigates to studio', async () => {
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    useQueryMock.mockReturnValue({
      data: {
        videoId: 'vid-123',
        title: 'Original Title',
        description: 'Original Description',
        thumbnailFid: 'thumb-1',
        categories: [{ id: 'music', name: 'Music' }],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    const titleInput = screen.getByLabelText('Title');
    const descriptionInput = screen.getByLabelText('Description');
    expect(titleInput).toHaveValue('Original Title');
    expect(descriptionInput).toHaveValue('Original Description');

    fireEvent.change(titleInput, { target: { value: '  Updated Title  ' } });
    fireEvent.change(descriptionInput, { target: { value: 'Updated Description' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(editMutateAsync).toHaveBeenCalledWith({
        params: { path: { id: 'vid-123' } },
        body: {
          title: 'Updated Title',
          description: 'Updated Description',
        },
      });
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/studio'] });
      expect(mockNavigate).toHaveBeenCalledWith('/studio');
    });
  });

  it('validates non-empty title before calling the edit endpoint', () => {
    useQueryMock.mockReturnValue({
      data: {
        videoId: 'vid-123',
        title: 'Original Title',
        description: 'Original Description',
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.');
    expect(editMutateAsync).not.toHaveBeenCalled();
  });

  it('displays an error when saving fails and handles missing videos', async () => {
    editMutateAsync.mockRejectedValueOnce(new Error('Update failed'));
    useQueryMock.mockReturnValue({
      data: {
        videoId: 'vid-123',
        title: 'Original Title',
        description: 'Original Description',
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Update failed');
    expect(mockNavigate).not.toHaveBeenCalled();

    editMutateAsync.mockRejectedValueOnce('unknown error');
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not update this video.');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockNavigate).toHaveBeenCalledWith('/studio');
  });

  it('shows loading skeletons and an error alert when the video cannot be loaded', () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
    });

    const { rerender } = renderPage();
    expect(screen.getByRole('status', { name: 'Loading video details' })).toBeInTheDocument();

    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Not found'),
    });
    rerender(
      <QueryClientProvider client={queryClient}>
        <EditVideoPage />
      </QueryClientProvider>
    );

    expect(screen.getByText('Video not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Studio' })).toHaveAttribute('href', '/studio');
  });

  it('handles missing videoId param, sparse video fields, and pending save state', () => {
    useParamsMock.mockReturnValue({});
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
    });

    const { rerender } = renderPage();
    expect(useQueryMock).toHaveBeenCalledWith(
      'get',
      '/api/videos/{id}',
      { params: { path: { id: '' } } },
      { enabled: false }
    );
    expect(screen.getByText('Video not found')).toBeInTheDocument();

    useParamsMock.mockReturnValue({ videoId: 'vid-sparse' });
    useQueryMock.mockReturnValue({
      data: {
        categories: [{ name: 'NoIdCategory' }],
      },
      isLoading: false,
      error: undefined,
    });
    useMutationMock.mockReturnValue({
      mutateAsync: editMutateAsync,
      isPending: true,
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <EditVideoPage />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText('Title')).toHaveValue('');
    expect(screen.getByLabelText('Description')).toHaveValue('');
    expect(screen.getByRole('img', { name: 'Video thumbnail' })).toBeInTheDocument();
    expect(screen.getByText('NoIdCategory')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });
});
