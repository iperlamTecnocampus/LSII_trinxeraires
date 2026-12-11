import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { VideoGrid } from '@/components/VideoGrid';
import { ProfileAbout } from './ProfileAbout';

import { components } from '@/api-schema';

type UserDTO = components['schemas']['UserDTO'];

interface ProfileTabsProps {
  profile: UserDTO;
}

const triggerClass =
  'relative h-12 flex-none rounded-none border-0 bg-transparent px-4 text-sm font-semibold text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent data-[state=active]:after:bg-primary';

export function ProfileTabs({ profile }: ProfileTabsProps) {
  const { t } = useTranslation();

  return (
    <Tabs defaultValue="videos" className="mt-6">
      <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0">
        <TabsTrigger value="videos" className={triggerClass}>
          {t('profile.tabs.videos')}
        </TabsTrigger>

        <TabsTrigger value="about" className={triggerClass}>
          {t('profile.tabs.about')}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="videos" className="pt-6">
        {/* Ara passem els vídeos reals de l'usuari */}
        <VideoGrid videos={profile.videos || []} />
      </TabsContent>

      <TabsContent value="about" className="pt-6">
        <ProfileAbout profile={profile} />
      </TabsContent>
    </Tabs>
  );
}
