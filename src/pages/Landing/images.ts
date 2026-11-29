// Real screenshots of the running app (seeded demo data), as optimised WebP at two widths.
import player from '@/assets/landing/player-1600.webp';
import playerSm from '@/assets/landing/player-800.webp';
import catalog from '@/assets/landing/catalog-1600.webp';
import catalogSm from '@/assets/landing/catalog-800.webp';
import courseDetail from '@/assets/landing/course-detail-1600.webp';
import courseDetailSm from '@/assets/landing/course-detail-800.webp';
import courseEditor from '@/assets/landing/course-editor-1600.webp';
import courseEditorSm from '@/assets/landing/course-editor-800.webp';
import dashboard from '@/assets/landing/dashboard-1600.webp';
import dashboardSm from '@/assets/landing/dashboard-800.webp';
import orgSwitcher from '@/assets/landing/org-switcher-1600.webp';
import orgSwitcherSm from '@/assets/landing/org-switcher-800.webp';
import orgCatalog from '@/assets/landing/org-catalog-1600.webp';
import orgCatalogSm from '@/assets/landing/org-catalog-800.webp';

export const shots = {
  player: { src: player, srcSmall: playerSm, width: 1600, height: 1000 },
  catalog: { src: catalog, srcSmall: catalogSm, width: 1600, height: 833 },
  courseDetail: { src: courseDetail, srcSmall: courseDetailSm, width: 1600, height: 1000 },
  courseEditor: { src: courseEditor, srcSmall: courseEditorSm, width: 1600, height: 867 },
  dashboard: { src: dashboard, srcSmall: dashboardSm, width: 1600, height: 667 },
  orgSwitcher: { src: orgSwitcher, srcSmall: orgSwitcherSm, width: 1600, height: 608 },
  orgCatalog: { src: orgCatalog, srcSmall: orgCatalogSm, width: 1600, height: 833 },
} as const;
