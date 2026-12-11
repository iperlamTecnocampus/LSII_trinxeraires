import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

import { ThumbnailSelector } from '@/components/upload/ThumbnailSelector';
import { VideoDetailsForm } from '@/components/upload/VideoDetailsForm';
import { VideoDropzone } from '@/components/upload/VideoDropzone';
import { VisibilitySelector } from '@/components/upload/VisibilitySelector';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { uploadFile } from '@/lib/fileApi';
import { $api } from '../lib/api';

export function UploadPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const createVideoMutation = $api.useMutation('post', '/api/videos/');
  const {
    data: categoryData,
    isLoading: categoriesLoading,
    error: categoriesError,
  } = $api.useQuery('get', '/api/categories/');
  const categories = (categoryData ?? [])
    .map((item) => ({ id: String(item.id ?? ''), name: item.name ?? '' }))
    .filter((item) => item.id && item.name);
  const [file, setFile] = useState<File | null>(null);
  const [videoFid, setVideoFid] = useState<string | null>(null);
  const [videoUploading, setVideoUploading] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailFid, setThumbnailFid] = useState<string | null>(null);
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const videoRequestId = useRef(0);
  const thumbnailRequestId = useRef(0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [language, setLanguage] = useState('English');

  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('public');

  const [publishReady, setPublishReady] = useState(false);

  const canPublish =
    videoFid !== null &&
    thumbnailFid !== null &&
    !videoUploading &&
    !thumbnailUploading &&
    !createVideoMutation.isPending &&
    !publishReady &&
    title.trim().length > 0;

  async function handleVideoChange(newFile: File | null) {
    const requestId = ++videoRequestId.current;
    setFile(newFile);
    setVideoFid(null);
    setVideoUploading(newFile !== null);
    setPublishReady(false);
    setUploadError(null);

    if (!newFile) {
      return;
    }

    try {
      const fid = await uploadFile('videos', newFile);
      if (requestId === videoRequestId.current) {
        setVideoFid(fid);
      }
    } catch (error) {
      if (requestId === videoRequestId.current) {
        setUploadError(
          t('upload.videoUploadFailed', {
            message: error instanceof Error ? error.message : t('common.tryAgain'),
          })
        );
      }
    } finally {
      if (requestId === videoRequestId.current) {
        setVideoUploading(false);
      }
    }
  }

  async function handleThumbnailChange(newFile: File | null) {
    const requestId = ++thumbnailRequestId.current;
    setThumbnailFile(newFile);
    setThumbnailFid(null);
    setThumbnailUploading(newFile !== null);
    setPublishReady(false);
    setUploadError(null);

    if (!newFile) {
      return;
    }

    try {
      const fid = await uploadFile('images', newFile);
      if (requestId === thumbnailRequestId.current) {
        setThumbnailFid(fid);
      }
    } catch (error) {
      if (requestId === thumbnailRequestId.current) {
        setUploadError(
          t('upload.thumbnailUploadFailed', {
            message: error instanceof Error ? error.message : t('common.tryAgain'),
          })
        );
      }
    } finally {
      if (requestId === thumbnailRequestId.current) {
        setThumbnailUploading(false);
      }
    }
  }

  async function handlePublish() {
    if (!canPublish || !videoFid || !thumbnailFid || createVideoMutation.isPending) {
      return;
    }

    setUploadError(null);

    try {
      const { error } = await createVideoMutation.mutateAsync({
        body: {
          title: title.trim(),
          description,
          categories: category ? [category] : [],
          videoFid,
          thumbnailFid,
        },
      });

      if (error) {
        const detail = (error as { detail?: string }).detail;
        throw new Error(detail || t('upload.submissionFailed'));
      }

      setPublishReady(true);
      navigate('/studio');
    } catch (error) {
      setPublishReady(false);
      setUploadError(error instanceof Error ? error.message : t('common.tryAgain'));
    }
  }

  function handleCancel() {
    videoRequestId.current++;
    thumbnailRequestId.current++;
    setFile(null);
    setVideoFid(null);
    setVideoUploading(false);
    setThumbnailFile(null);
    setThumbnailFid(null);
    setThumbnailUploading(false);
    setUploadError(null);
    setTitle('');
    setDescription('');
    setCategory('');
    setLanguage('English');
    setVisibility('public');
    setPublishReady(false);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold">{t('upload.title')}</h1>

        <p className="mt-1 text-sm text-muted-foreground">{t('upload.subtitle')}</p>
      </header>

      <div className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <CardTitle>{t('upload.videoFileTitle')}</CardTitle>
          </CardHeader>

          <CardContent>
            <VideoDropzone
              file={file}
              thumbnailFile={thumbnailFile}
              videoUploading={videoUploading}
              thumbnailUploading={thumbnailUploading}
              onFileChange={handleVideoChange}
              onThumbnailChange={(newFile) => void handleThumbnailChange(newFile)}
              onInvalidFile={setUploadError}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <VideoDetailsForm
              title={title}
              description={description}
              category={category}
              categories={categories}
              categoriesLoading={categoriesLoading}
              categoriesError={categoriesError?.message ?? null}
              language={language}
              onTitleChange={(value) => {
                setTitle(value);
                setPublishReady(false);
              }}
              onDescriptionChange={setDescription}
              onCategoryChange={setCategory}
              onLanguageChange={setLanguage}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <ThumbnailSelector
              thumbnailFile={thumbnailFile}
              uploaded={thumbnailFid !== null}
              onThumbnailChange={handleThumbnailChange}
              onInvalidFile={setUploadError}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <VisibilitySelector value={visibility} onChange={setVisibility} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('upload.summaryTitle')}</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t('upload.summaryVideo')}</span>

                <span className="max-w-[60%] truncate text-right">{file?.name ?? t('upload.noVideoSelected')}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t('upload.summaryThumbnail')}</span>
                <span className="max-w-[60%] truncate text-right">
                  {thumbnailFile?.name ?? t('upload.noThumbnailSelected')}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t('upload.summaryTitleLabel')}</span>

                <span className="max-w-[60%] truncate text-right">{title || t('upload.noTitle')}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{t('upload.summaryVisibility')}</span>

                <span>{t(`upload.visibility.${visibility}.title`)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {uploadError && (
          <Alert variant="destructive">
            <AlertTitle>{t('upload.uploadFailedTitle')}</AlertTitle>
            <AlertDescription>{uploadError}</AlertDescription>
          </Alert>
        )}

        {publishReady && (
          <Alert>
            <AlertTitle>{t('upload.submittedTitle')}</AlertTitle>
            <AlertDescription>{t('upload.submittedDescription')}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={handleCancel} disabled={createVideoMutation.isPending}>
            {t('common.cancel')}
          </Button>

          <Button type="button" disabled={!canPublish} data-testid="upload-submit-button" onClick={handlePublish}>
            {createVideoMutation.isPending ? t('upload.submitting') : t('upload.submitVideo')}
          </Button>
        </div>
      </div>
    </div>
  );
}
