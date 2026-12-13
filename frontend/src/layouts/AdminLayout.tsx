import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  User,
  FolderOpen,
  Code2,
  Briefcase,
  GraduationCap,
  Award,
  FileText,
  MessageSquare,
  Image,
  File,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  Sun,
  Moon,
  Monitor,
  Loader2,
  MailOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { contactService, notificationService } from '@/services/api';
import GlobalSearch from '@/components/admin/GlobalSearch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/klouviAdmin', icon: LayoutDashboard, label: 'Tableau de bord', end: true },
  { to: '/klouviAdmin/profile', icon: User, label: 'Profil' },
  { to: '/klouviAdmin/projects', icon: FolderOpen, label: 'Projets' },
  { to: '/klouviAdmin/skills', icon: Code2, label: 'Compétences' },
  { to: '/klouviAdmin/experiences', icon: Briefcase, label: 'Expériences' },
  { to: '/klouviAdmin/educations', icon: GraduationCap, label: 'Formations' },
  { to: '/klouviAdmin/certifications', icon: Award, label: 'Certifications' },
  { to: '/klouviAdmin/posts', icon: FileText, label: 'Articles' },
  { to: '/klouviAdmin/messages', icon: MessageSquare, label: 'Messages' },
  { to: '/klouviAdmin/media', icon: Image, label: 'Médias' },
  { to: '/klouviAdmin/cv', icon: File, label: 'CV' },
  { to: '/klouviAdmin/settings', icon: Settings, label: 'Paramètres', adminOnly: true },
];

function relativeDate(value: string): string {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `il y a ${days} j`;
  return date.toLocaleDateString('fr-FR');
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: notifications, isLoading: notificationsLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.list(),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  // Marque la notification comme lue et la retire de la cloche au clic.
  const markRead = useMutation({
    mutationFn: (id: string) => contactService.toggleRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['messages'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const openNotification = (url: string, id?: string) => {
    if (id) {
      setClearedIds((current) => (current.includes(id) ? current : [...current, id]));
      markRead.mutate(id);
    }
    navigate(url);
  };

  const allNotifications = notifications?.data.items ?? [];
  // Mise à jour optimiste : le badge baisse dès le clic, avant même le refetch.
  const unreadCount = Math.max(
    0,
    (notifications?.data.unread_count ?? 0) -
      allNotifications.filter((item) => !item.is_read && clearedIds.includes(item.id)).length
  );
  const notificationItems = allNotifications.filter((item) => !clearedIds.includes(item.id));

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const visibleNavItems = navItems.filter((item) => {
    if (item.adminOnly && user?.role !== 'ADMIN') return false;
    return true;
  });

  const themeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  const ThemeIcon = themeIcon;

  return (
    <div className="min-h-screen bg-muted/40">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lg:hidden flex items-center gap-3 h-16 px-4 border-b bg-background">
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} aria-label="Ouvrir le menu">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 flex-1">
          <div className="h-6 w-6 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">
            JP
          </div>
          <span className="font-bold">Admin</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Rechercher"
          onClick={() => setMobileSearchOpen((value) => !value)}
        >
          <Search className="h-5 w-5" />
        </Button>
        <NotificationBell
          unreadCount={unreadCount}
          isLoading={notificationsLoading}
          items={notificationItems}
          onNavigate={openNotification}
          compact
        />
      </div>

      {mobileSearchOpen && (
        <div className="lg:hidden border-b bg-background p-4">
          <GlobalSearch autoFocus />
        </div>
      )}

      <div className="flex">
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-64 bg-background border-r transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:z-10',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <div className="flex h-16 items-center justify-between px-6 border-b">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                JP
              </div>
              <span className="text-lg font-bold">Admin</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100vh-8rem)]">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )
                }
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {item.to === '/klouviAdmin/messages' && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t">
            <div className="flex items-center gap-3 mb-3 px-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full justify-start gap-2"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="hidden lg:flex items-center justify-between h-16 px-8 border-b bg-background">
            <div className="flex items-center gap-4 flex-1 max-w-xl">
              <GlobalSearch />
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell
                unreadCount={unreadCount}
                isLoading={notificationsLoading}
                items={notificationItems}
                onNavigate={openNotification}
              />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Thème">
                    <ThemeIcon className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setTheme('light')}>
                    <Sun className="mr-2 h-4 w-4" />
                    Clair
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme('dark')}>
                    <Moon className="mr-2 h-4 w-4" />
                    Sombre
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTheme('system')}>
                    <Monitor className="mr-2 h-4 w-4" />
                    Système
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="flex items-center gap-3 pl-4 border-l">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">{user?.role}</p>
                </div>
                <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          <main className="p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

interface NotificationBellProps {
  unreadCount: number;
  isLoading: boolean;
  items: {
    id: string;
    title: string;
    name: string;
    subject: string;
    preview: string;
    is_read: boolean;
    created_at: string;
    url: string;
  }[];
  onNavigate: (url: string, id?: string) => void;
  compact?: boolean;
}

function NotificationBell({
  unreadCount,
  isLoading,
  items,
  onNavigate,
  compact = false,
}: NotificationBellProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn('p-0', compact ? 'w-[calc(100vw-2rem)] max-w-sm' : 'w-80')}>
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-semibold">Notifications</span>
          <span className="text-xs text-muted-foreground">
            {unreadCount === 0
              ? 'Tout est lu'
              : `${unreadCount} non lu${unreadCount > 1 ? 's' : ''}`}
          </span>
        </div>
        <div className="max-h-80 overflow-y-auto p-1">
          {isLoading ? (
            <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Chargement...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <MailOpen className="h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Aucune notification</p>
            </div>
          ) : (
            items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => onNavigate(item.url, item.id)}
                className={cn(
                  'flex flex-col items-start gap-1 px-4 py-3',
                  !item.is_read && 'bg-primary/5'
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className={cn('text-sm', !item.is_read && 'font-semibold')}>
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {relativeDate(item.created_at)}
                  </span>
                </div>
                <span className="w-full truncate text-xs font-medium">{item.name}</span>
                <span className="w-full truncate text-xs text-muted-foreground">
                  {item.subject} · {item.preview}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
        <div className="border-t p-1">
          <DropdownMenuItem
            onSelect={() => onNavigate('/klouviAdmin/messages')}
            className="justify-center font-medium text-primary"
          >
            Voir tous les messages
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
