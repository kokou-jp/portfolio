import { useQuery } from '@tanstack/react-query';
import { usePageMeta } from '@/hooks/use-page-meta';
import { dashboardService } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import VisitsChart from '@/components/admin/VisitsChart';
import PopularList from '@/components/admin/PopularList';
import {
  FolderOpen,
  FileText,
  Code2,
  MessageSquare,
  MailOpen,
  Download,
  Eye,
  TrendingUp,
} from 'lucide-react';

const statCards = [
  { key: 'projects_count', label: 'Projets', icon: FolderOpen, color: 'text-blue-500' },
  { key: 'posts_count', label: 'Articles', icon: FileText, color: 'text-green-500' },
  { key: 'skills_count', label: 'Compétences', icon: Code2, color: 'text-purple-500' },
  { key: 'messages_count', label: 'Messages', icon: MessageSquare, color: 'text-orange-500' },
  { key: 'unread_messages_count', label: 'Non lus', icon: MailOpen, color: 'text-red-500' },
  { key: 'cv_downloads', label: 'Téléchargements CV', icon: Download, color: 'text-cyan-500' },
];

export default function DashboardPage() {
  usePageMeta({
    title: 'Tableau de bord',
    description: 'Vue d\'ensemble de votre portfolio.',
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: dashboardService.getStats,
  });

  const { data: visits, isLoading: visitsLoading } = useQuery({
    queryKey: ['dashboard', 'visits', '30_days'],
    queryFn: () => dashboardService.getVisits('30_days'),
  });

  const { data: popularProjects, isLoading: projectsLoading } = useQuery({
    queryKey: ['dashboard', 'popular-projects'],
    queryFn: dashboardService.getPopularProjects,
  });

  const { data: popularPosts, isLoading: postsLoading } = useQuery({
    queryKey: ['dashboard', 'popular-posts'],
    queryFn: dashboardService.getPopularPosts,
  });

  const statsData = stats?.data;
  const visitsData = visits?.data || [];
  const projectsData = popularProjects?.data || [];
  const postsData = popularPosts?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Tableau de bord</h1>
        <p className="text-muted-foreground">Vue d'ensemble de votre portfolio</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <Card key={card.key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.label}</CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-2xl font-bold">
                  {statsData?.[card.key as keyof typeof statsData]?.toLocaleString() ?? 0}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visites aujourd'hui</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{statsData?.today_visits?.toLocaleString() ?? 0}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cette semaine</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{statsData?.week_visits?.toLocaleString() ?? 0}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ce mois</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{statsData?.month_visits?.toLocaleString() ?? 0}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">{statsData?.total_visits?.toLocaleString() ?? 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <VisitsChart data={visitsData} isLoading={visitsLoading} />

      <div className="grid gap-4 lg:grid-cols-2">
        <PopularList
          title="Projets populaires"
          description="Top 5 des projets les plus consultés"
          items={projectsData}
          baseUrl="/projects/"
          isLoading={projectsLoading}
          emptyLabel="Aucun projet enregistré"
        />
        <PopularList
          title="Articles populaires"
          description="Top 5 des articles les plus consultés"
          items={postsData}
          baseUrl="/articles/"
          isLoading={postsLoading}
          emptyLabel="Aucun article publié"
        />
      </div>
    </div>
  );
}
