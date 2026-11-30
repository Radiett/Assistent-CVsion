import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    FileSearch,
    Briefcase,
    History,
    Settings,
    Compass,
    X,
    Upload,
    ShieldCheck,
    Cpu,
    FileText,
    Download,
    CheckCircle2,
    AlertTriangle,
    Layers,
    GripVertical,
    Move,
} from 'lucide-react';

interface WorkspaceTelemetry {
    db_online: boolean;
    gemini_configured: boolean;
    gemini_model: string;
    total_documents: number;
    completed_analyses: number;
    highest_score: number | null;
    total_job_matches: number;
    latest_analysis: {
        id: number;
        filename: string;
        overall_score: number;
        completed_at: string | null;
    } | null;
    latest_match: {
        id: number;
        job_title: string;
        match_score: number;
    } | null;
}

const RUBRIC_WEIGHTS = [
    { name: 'Work Experience', weight: 20 },
    { name: 'CV Structure', weight: 15 },
    { name: 'Skills & Relevance', weight: 15 },
    { name: 'Professional Summary', weight: 10 },
    { name: 'Education', weight: 10 },
    { name: 'Achievements', weight: 10 },
    { name: 'Language & Grammar', weight: 10 },
    { name: 'ATS Readability', weight: 10 },
];

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    badge?: string;
    children: React.ReactNode;
    primaryAction?: {
        label: string;
        href: string;
    };
    secondaryAction?: React.ReactNode;
}

interface NavItem {
    name: string;
    shortName: string;
    description: string;
    href: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const navItems: NavItem[] = [
    {
        name: 'Dashboard',
        shortName: 'Dashboard',
        description: 'Ringkasan & Skor',
        href: '/',
        icon: LayoutDashboard,
    },
    {
        name: 'CV Analyzer',
        shortName: 'Analyzer',
        description: 'Unggah & Evaluasi PDF',
        href: '/analyzer',
        icon: FileSearch,
    },
    {
        name: 'Job Matching',
        shortName: 'Job Match',
        description: 'Kesesuaian Lowongan',
        href: '/job-matching',
        icon: Briefcase,
    },
    {
        name: 'Analysis History',
        shortName: 'History',
        description: 'Arsip & Komparasi',
        href: '/history',
        icon: History,
    },
    {
        name: 'Settings',
        shortName: 'Settings',
        description: 'Sistem & Privasi',
        href: '/settings',
        icon: Settings,
    },
];

const WHEEL_SIZE = 348;
const WHEEL_CENTER = WHEEL_SIZE / 2;
const ORBIT_RADIUS = 114;
const RADIAL_STORAGE_KEY = 'cvsion_radial_pos_v1';

function clampPosition(x: number, y: number, width = 148, height = 56) {
    if (typeof window === 'undefined') {
        return { x, y };
    }
    const maxX = Math.max(8, window.innerWidth - width - 8);
    const maxY = Math.max(8, window.innerHeight - height - 8);
    return {
        x: Math.min(Math.max(8, Math.round(x)), maxX),
        y: Math.min(Math.max(8, Math.round(y)), maxY),
    };
}

function getRadialPosition(index: number, total: number) {
    const angleDeg = -90 + (index * 360) / total;
    const angleRad = (angleDeg * Math.PI) / 180;
    return {
        x: Math.round(WHEEL_CENTER + ORBIT_RADIUS * Math.cos(angleRad)),
        y: Math.round(WHEEL_CENTER + ORBIT_RADIUS * Math.sin(angleRad)),
        angleDeg,
    };
}

export default function AppLayout({
    title,
    subtitle,
    badge,
    children,
    primaryAction,
    secondaryAction,
}: AppLayoutProps) {
    const page = usePage<{ workspaceTelemetry?: WorkspaceTelemetry }>();
    const { url } = page;
    const telemetry = page.props.workspaceTelemetry;
    const [radialOpen, setRadialOpen] = useState(false);
    const [radialPinned, setRadialPinned] = useState(false);
    const [hoveredItem, setHoveredItem] = useState<NavItem | null>(null);
    const [isNavigating, setIsNavigating] = useState(false);
    const [radialPos, setRadialPos] = useState<{ x: number; y: number }>({
        x: 12,
        y: 280,
    });
    const [isDragging, setIsDragging] = useState(false);
    const radialContainerRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<number | null>(null);
    const dragStateRef = useRef<{
        active: boolean;
        moved: boolean;
        startX: number;
        startY: number;
        initialX: number;
        initialY: number;
    }>({
        active: false,
        moved: false,
        startX: 0,
        startY: 0,
        initialX: 12,
        initialY: 280,
    });

    const clearCloseTimer = () => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const saveRadialPosition = (pos: { x: number; y: number }) => {
        setRadialPos(pos);
        try {
            window.localStorage.setItem(RADIAL_STORAGE_KEY, JSON.stringify(pos));
        } catch {
            // Ignore storage quota errors
        }
    };

    useEffect(() => {
        const defaultY = Math.max(80, Math.round(window.innerHeight / 2 - 28));
        try {
            const raw = window.localStorage.getItem(RADIAL_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as { x?: number; y?: number };
                if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
                    setRadialPos(clampPosition(parsed.x, parsed.y));
                    return;
                }
            }
        } catch {
            // Fall back to default position
        }
        setRadialPos(clampPosition(12, defaultY));
    }, []);

    useEffect(() => {
        const handleResize = () => {
            setRadialPos((prev) => clampPosition(prev.x, prev.y));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handlePointerDownDrag = (event: React.PointerEvent<HTMLElement>) => {
        if (event.button !== 0) {
            return;
        }
        clearCloseTimer();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStateRef.current = {
            active: true,
            moved: false,
            startX: event.clientX,
            startY: event.clientY,
            initialX: radialPos.x,
            initialY: radialPos.y,
        };
    };

    const handlePointerMoveDrag = (event: React.PointerEvent<HTMLElement>) => {
        if (!dragStateRef.current.active) {
            return;
        }
        const dx = event.clientX - dragStateRef.current.startX;
        const dy = event.clientY - dragStateRef.current.startY;
        if (!dragStateRef.current.moved && Math.hypot(dx, dy) < 5) {
            return;
        }
        dragStateRef.current.moved = true;
        setIsDragging(true);
        const nextPos = clampPosition(
            dragStateRef.current.initialX + dx,
            dragStateRef.current.initialY + dy
        );
        setRadialPos(nextPos);
    };

    const handlePointerUpDrag = (event: React.PointerEvent<HTMLElement>) => {
        if (!dragStateRef.current.active) {
            return;
        }
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        const wasMoved = dragStateRef.current.moved;
        dragStateRef.current.active = false;
        setIsDragging(false);
        if (wasMoved) {
            saveRadialPosition(radialPos);
        }
    };

    const handleKeyboardMove = (event: React.KeyboardEvent<HTMLElement>) => {
        const step = 32;
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            saveRadialPosition(clampPosition(radialPos.x, radialPos.y - step));
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            saveRadialPosition(clampPosition(radialPos.x, radialPos.y + step));
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            saveRadialPosition(clampPosition(radialPos.x - step, radialPos.y));
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            saveRadialPosition(clampPosition(radialPos.x + step, radialPos.y));
        }
    };

    const handleMouseEnterHub = () => {
        if (dragStateRef.current.active) {
            return;
        }
        clearCloseTimer();
        setRadialOpen(true);
    };

    const handleMouseLeaveHub = () => {
        if (dragStateRef.current.active) {
            return;
        }
        clearCloseTimer();
        closeTimerRef.current = window.setTimeout(() => {
            setHoveredItem(null);
            if (!radialPinned) {
                setRadialOpen(false);
            }
        }, 140);
    };

    useEffect(() => {
        const removeStart = router.on('start', () => setIsNavigating(true));
        const removeFinish = router.on('finish', () => {
            setIsNavigating(false);
            setRadialOpen(false);
            setRadialPinned(false);
        });

        return () => {
            clearCloseTimer();
            removeStart();
            removeFinish();
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && (radialOpen || radialPinned)) {
                setRadialOpen(false);
                setRadialPinned(false);
            }
        };
        const handlePointerDown = (event: MouseEvent) => {
            if (
                (radialOpen || radialPinned) &&
                radialContainerRef.current &&
                !radialContainerRef.current.contains(event.target as Node)
            ) {
                setRadialOpen(false);
                setRadialPinned(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('mousedown', handlePointerDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('mousedown', handlePointerDown);
        };
    }, [radialOpen, radialPinned]);

    const isActive = (href: string) => {
        if (href === '/') {
            return url === '/';
        }
        if (href === '/analyzer' && url.startsWith('/analyses')) {
            return true;
        }
        return url.startsWith(href);
    };

    const currentNavItem =
        navItems.find((item) => isActive(item.href)) ?? navItems[0];
    const inspectedItem = hoveredItem ?? currentNavItem;
    const InspectedIcon = inspectedItem.icon;
    const isMenuVisible = radialOpen || radialPinned;

    const expandedPos =
        typeof window !== 'undefined'
            ? {
                  left: Math.min(
                      Math.max(8, radialPos.x - 100),
                      Math.max(8, window.innerWidth - WHEEL_SIZE - 8)
                  ),
                  top: Math.min(
                      Math.max(8, radialPos.y - WHEEL_CENTER + 26),
                      Math.max(8, window.innerHeight - WHEEL_SIZE - 8)
                  ),
              }
            : { left: radialPos.x, top: radialPos.y };

    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
            <Head title={title} />

            <a
                href="#main-workspace"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0F172A] focus:text-white focus:rounded-md focus:text-sm focus:font-medium"
            >
                Lewati ke konten utama
            </a>

            {/* Draggable Radial Navigation Hub: Movable Anywhere + Hover Triggered Strictly on Orb */}
            <aside
                ref={radialContainerRef}
                aria-label="Navigasi Radial Utama (Dapat Digeser)"
                style={{
                    left: `${isMenuVisible ? expandedPos.left : radialPos.x}px`,
                    top: `${isMenuVisible ? expandedPos.top : radialPos.y}px`,
                }}
                className="fixed z-50 select-none touch-none"
            >
                {!isMenuVisible ? (
                    <div className="inline-flex items-center rounded-full bg-[#0F172A] text-white border-2 border-[#1D4ED8] hover:border-[#93C5FD] shadow-md">
                        {/* Drag Handle Button (Mouse Drag, Touch Drag, or Arrow Keys) */}
                        <button
                            type="button"
                            onPointerDown={handlePointerDownDrag}
                            onPointerMove={handlePointerMoveDrag}
                            onPointerUp={handlePointerUpDrag}
                            onKeyDown={handleKeyboardMove}
                            aria-label="Geser posisi tombol radial (Tahan & geser dengan mouse, atau gunakan tombol panah keyboard)"
                            title="Tahan & geser untuk memindahkan posisi Radial Bar"
                            className={`pl-2.5 pr-1.5 py-2 min-h-[48px] min-w-[36px] rounded-l-full text-[#93C5FD] hover:text-white hover:bg-[#1E293B] active:bg-[#334155] flex items-center justify-center border-r border-[#1E293B] ${
                                isDragging ? 'cursor-grabbing' : 'cursor-grab'
                            }`}
                        >
                            <GripVertical className="w-4 h-4" aria-hidden={true} />
                        </button>

                        {/* Hover / Click Orb Trigger */}
                        <button
                            type="button"
                            onMouseEnter={handleMouseEnterHub}
                            onPointerDown={handlePointerDownDrag}
                            onPointerMove={handlePointerMoveDrag}
                            onPointerUp={(e) => {
                                const moved = dragStateRef.current.moved;
                                handlePointerUpDrag(e);
                                if (!moved) {
                                    clearCloseTimer();
                                    setRadialOpen(true);
                                    setRadialPinned(true);
                                }
                            }}
                            aria-expanded={false}
                            aria-controls="radial-navigation-wheel"
                            aria-label={`Buka menu lingkaran navigasi (Halaman aktif: ${currentNavItem.name})`}
                            className="group flex items-center gap-2 pl-2 pr-3.5 py-2 min-h-[48px] rounded-r-full hover:bg-[#1E293B] active:bg-[#334155] transition-colors"
                        >
                            <span className="w-8 h-8 rounded-full bg-[#1D4ED8] group-hover:bg-[#2563EB] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:rotate-45">
                                <Compass className="w-4 h-4 text-white" aria-hidden={true} />
                            </span>
                            <span className="text-left pr-0.5">
                                <span className="block text-[9px] font-mono uppercase tracking-wider text-[#CBD5E1] group-hover:text-[#93C5FD] transition-colors">
                                    Radial • Geser
                                </span>
                                <span className="block text-xs font-bold text-white leading-tight">
                                    {currentNavItem.shortName}
                                </span>
                            </span>
                        </button>
                    </div>
                ) : (
                    <div
                        id="radial-navigation-wheel"
                        role="dialog"
                        aria-modal="false"
                        aria-label="Lingkaran Menu Navigasi"
                        onMouseEnter={handleMouseEnterHub}
                        onMouseLeave={handleMouseLeaveHub}
                        style={{ width: `${WHEEL_SIZE}px`, height: `${WHEEL_SIZE}px` }}
                        className={`relative rounded-full bg-[#0F172A] text-white border-2 transition-colors duration-150 ${
                            hoveredItem ? 'border-[#93C5FD]' : 'border-[#64748B]'
                        } shadow-xl`}
                    >
                        {/* Orbital Ring, Hover Target Ring & Radial Spokes SVG */}
                        <svg
                            width={WHEEL_SIZE}
                            height={WHEEL_SIZE}
                            viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
                            className="absolute inset-0 pointer-events-none"
                            aria-hidden={true}
                        >
                            {/* Outer Decorative Track */}
                            <circle
                                cx={WHEEL_CENTER}
                                cy={WHEEL_CENTER}
                                r={ORBIT_RADIUS + 42}
                                fill="none"
                                stroke="#1E293B"
                                strokeWidth="1.5"
                            />
                            {/* Main Orbital Ring */}
                            <circle
                                cx={WHEEL_CENTER}
                                cy={WHEEL_CENTER}
                                r={ORBIT_RADIUS}
                                fill="none"
                                stroke={hoveredItem ? '#475569' : '#334155'}
                                strokeWidth="1.5"
                                strokeDasharray="5 5"
                            />
                            {/* Inner Core Ring */}
                            <circle
                                cx={WHEEL_CENTER}
                                cy={WHEEL_CENTER}
                                r={66}
                                fill="none"
                                stroke={hoveredItem ? '#3B82F6' : '#334155'}
                                strokeWidth="1.5"
                            />
                            {navItems.map((item, index) => {
                                const pos = getRadialPosition(index, navItems.length);
                                const active = isActive(item.href);
                                const isHovered = hoveredItem?.href === item.href;
                                return (
                                    <g key={item.href}>
                                        <line
                                            x1={WHEEL_CENTER}
                                            y1={WHEEL_CENTER}
                                            x2={pos.x}
                                            y2={pos.y}
                                            stroke={
                                                isHovered
                                                    ? '#93C5FD'
                                                    : active
                                                      ? '#3B82F6'
                                                      : '#334155'
                                            }
                                            strokeWidth={isHovered ? '3' : active ? '2' : '1'}
                                        />
                                        {isHovered && (
                                            <circle
                                                cx={pos.x}
                                                cy={pos.y}
                                                r={46}
                                                fill="none"
                                                stroke="#93C5FD"
                                                strokeWidth="1.5"
                                                strokeDasharray="4 3"
                                            />
                                        )}
                                    </g>
                                );
                            })}
                        </svg>

                        {/* Center Hub Live Hover Inspector, Drag Handle & Close Trigger */}
                        <div
                            onPointerDown={handlePointerDownDrag}
                            onPointerMove={handlePointerMoveDrag}
                            onPointerUp={handlePointerUpDrag}
                            style={{
                                left: `${WHEEL_CENTER}px`,
                                top: `${WHEEL_CENTER}px`,
                            }}
                            title="Tahan & geser lingkaran tengah ini untuk memindahkan Radial Bar"
                            className={`absolute -translate-x-1/2 -translate-y-1/2 w-[128px] h-[128px] rounded-full bg-[#1E293B] border-2 transition-colors duration-150 flex flex-col items-center justify-center text-center p-2.5 z-10 ${
                                hoveredItem ? 'border-[#93C5FD]' : 'border-[#64748B]'
                            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                        >
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-wider text-[#93C5FD]">
                                <Move className="w-3 h-3" aria-hidden={true} />
                                <span>
                                    {isDragging
                                        ? 'Menggeser...'
                                        : hoveredItem
                                          ? 'Sorot Menu'
                                          : 'Geser Hub'}
                                </span>
                            </span>
                            <div className="flex items-center gap-1 mt-0.5">
                                <InspectedIcon
                                    className="w-3.5 h-3.5 text-[#93C5FD] shrink-0"
                                    aria-hidden={true}
                                />
                                <span className="text-xs font-bold text-white leading-tight block truncate max-w-[84px]">
                                    {inspectedItem.name}
                                </span>
                            </div>
                            <span className="text-[10px] text-[#CBD5E1] leading-tight mt-0.5 block line-clamp-1 max-w-[104px]">
                                {inspectedItem.description}
                            </span>
                            <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={() => {
                                    clearCloseTimer();
                                    setHoveredItem(null);
                                    setRadialOpen(false);
                                    setRadialPinned(false);
                                }}
                                aria-label="Tutup menu lingkaran navigasi"
                                className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 min-h-[26px] rounded-full bg-[#0F172A] text-[10px] font-mono text-[#CBD5E1] border border-[#64748B] hover:bg-[#1D4ED8] hover:text-white hover:border-white active:bg-[#1E40AF] transition-colors"
                            >
                                <X className="w-3 h-3" aria-hidden={true} />
                                <span>Tutup</span>
                            </button>
                        </div>

                        {/* Circular Navigation Nodes with Hover States */}
                        <nav aria-label="Item Navigasi Radial">
                            {navItems.map((item, index) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                const isHovered = hoveredItem?.href === item.href;
                                const pos = getRadialPosition(index, navItems.length);

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => {
                                            clearCloseTimer();
                                            setRadialOpen(false);
                                            setRadialPinned(false);
                                        }}
                                        onMouseEnter={() => setHoveredItem(item)}
                                        onMouseLeave={() => setHoveredItem(null)}
                                        onFocus={() => setHoveredItem(item)}
                                        onBlur={() => setHoveredItem(null)}
                                        aria-current={active ? 'page' : undefined}
                                        style={{
                                            left: `${pos.x}px`,
                                            top: `${pos.y}px`,
                                        }}
                                        className={`group/node absolute -translate-x-1/2 -translate-y-1/2 w-[86px] min-h-[68px] rounded-full flex flex-col items-center justify-center text-center px-2 py-1.5 border-2 transition-all duration-150 ease-out hover:scale-110 focus-visible:outline-white z-20 ${
                                            active
                                                ? 'bg-[#1D4ED8] text-white border-[#93C5FD] font-semibold hover:bg-[#1E40AF] hover:border-white'
                                            : isHovered
                                              ? 'bg-[#1D4ED8] text-white border-white font-semibold'
                                              : 'bg-[#1E293B] text-white border-[#64748B] hover:bg-[#1D4ED8] hover:border-white active:bg-[#0F172A]'
                                        }`}
                                    >
                                        <span
                                            className={`w-7 h-7 rounded-full flex items-center justify-center mb-1 transition-colors ${
                                                active || isHovered
                                                    ? 'bg-[#1E3A8A] text-white'
                                                    : 'bg-[#0F172A] text-[#93C5FD] group-hover/node:bg-[#1E3A8A] group-hover/node:text-white'
                                            }`}
                                        >
                                            <Icon
                                                className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover/node:scale-110"
                                                aria-hidden={true}
                                            />
                                        </span>
                                        <span className="text-[11px] leading-tight block truncate max-w-[74px]">
                                            {item.shortName}
                                        </span>
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>
                )}
            </aside>

            {/* Top Executive Workspace Bar (Full-Width, Compact Left/Right Margins) */}
            <div className="bg-[#0F172A] text-white border-b border-[#1E293B] px-3 py-2.5 sm:px-4 lg:px-5">
                <div className="w-full flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/"
                            className="flex items-center gap-2.5 focus-visible:outline-white rounded-md group"
                        >
                            <span className="w-8 h-8 rounded-lg bg-[#1D4ED8] border border-[#60A5FA] inline-flex items-center justify-center font-mono font-bold text-xs text-white">
                                CV
                            </span>
                            <div>
                                <span className="text-sm font-bold tracking-tight text-white block group-hover:text-[#93C5FD] transition-colors">
                                    Asisstent CVsion
                                </span>
                                <span className="text-[11px] text-[#CBD5E1] block">
                                    AI Career Dossier Studio
                                </span>
                            </div>
                        </Link>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#1E293B] border border-[#334155] text-[#CBD5E1]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden={true} />
                            <span>Penyimpanan Privat Lokal (127.0.0.1)</span>
                            <span className="text-[#64748B]">|</span>
                            <Cpu className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" aria-hidden={true} />
                            <span className="font-mono text-white">
                                {telemetry?.gemini_model ?? 'Gemini v2.0.0'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setRadialOpen((prev) => !prev);
                                setRadialPinned((prev) => !prev);
                            }}
                            aria-expanded={isMenuVisible}
                            aria-controls="radial-navigation-wheel"
                            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-lg bg-[#1E293B] text-white border border-[#64748B] hover:bg-[#334155] active:bg-[#0F172A] text-xs font-medium"
                        >
                            <Compass className="w-4 h-4 text-[#93C5FD]" aria-hidden={true} />
                            <span>{isMenuVisible ? 'Tutup Radial' : 'Menu Radial'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area with Compact Outer Margins & Balanced Left/Right Studio Wings */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white border-b border-[#CBD5E1] px-3 py-4 sm:px-4 lg:px-5">
                    <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                            {badge && (
                                <span className="inline-block font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                    {badge}
                                </span>
                            )}
                            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="text-sm text-[#475569] max-w-3xl">
                                    {subtitle}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {secondaryAction}
                            {primaryAction && (
                                <Link
                                    href={primaryAction.href}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:bg-[#1E3A8A] transition-colors"
                                >
                                    <Upload className="w-4 h-4" aria-hidden={true} />
                                    <span>{primaryAction.label}</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                {isNavigating && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="bg-[#EFF6FF] border-b border-[#93C5FD] px-4 py-2 text-xs font-medium text-[#1E3A8A] text-center"
                    >
                        Memuat data workspace...
                    </div>
                )}

                <div className="flex-1 px-3 py-5 sm:px-4 lg:px-5">
                    <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                        {/* Left Wing: Active Module Status & Dossier Shortcuts (No Hover Trigger Here) */}
                        <aside
                            aria-label="Stasiun Kendali Kiri"
                            className="hidden xl:flex xl:col-span-2 flex-col gap-4 sticky top-5"
                        >
                            {/* Active Module Info Card */}
                            <div className="rounded-xl bg-[#0F172A] text-white border border-[#1E293B] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#93C5FD]">
                                        Radial Command
                                    </span>
                                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#1E293B] text-[#CBD5E1] border border-[#475569]">
                                        360° Hub
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-[#1D4ED8] border border-[#93C5FD] flex items-center justify-center shrink-0">
                                        <Compass className="w-5 h-5 text-white" aria-hidden={true} />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-xs text-[#CBD5E1] block">
                                            Modul Aktif:
                                        </span>
                                        <span className="text-sm font-bold text-white block truncate">
                                            {currentNavItem.name}
                                        </span>
                                    </div>
                                </div>
                                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                                    Tahan & geser tombol kapsul Radial ke posisi mana saja di layar agar tidak menutupi konten.
                                </p>
                                <div className="grid grid-cols-1 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            clearCloseTimer();
                                            setRadialOpen(true);
                                            setRadialPinned(true);
                                        }}
                                        aria-expanded={isMenuVisible}
                                        aria-controls="radial-navigation-wheel"
                                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold border border-[#60A5FA] hover:bg-[#1E40AF] active:bg-[#1E3A8A] transition-colors"
                                    >
                                        <Compass className="w-4 h-4" aria-hidden={true} />
                                        <span>Buka Lingkaran Menu</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const defaultY = Math.max(
                                                80,
                                                Math.round(window.innerHeight / 2 - 28)
                                            );
                                            saveRadialPosition(clampPosition(12, defaultY));
                                        }}
                                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-[#1E293B] text-[#CBD5E1] text-xs font-medium border border-[#64748B] hover:bg-[#334155] hover:text-white active:bg-[#0F172A] transition-colors"
                                    >
                                        <Move className="w-3.5 h-3.5" aria-hidden={true} />
                                        <span>Reset Posisi Radial</span>
                                    </button>
                                </div>
                            </div>

                            {/* Latest CV Dossier Quick Access Card */}
                            <div className="rounded-xl bg-white border border-[#CBD5E1] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                                        Dossier Terakhir
                                    </span>
                                    <FileText className="w-4 h-4 text-[#1D4ED8]" aria-hidden={true} />
                                </div>
                                {telemetry?.latest_analysis ? (
                                    <div className="space-y-2.5">
                                        <div>
                                            <span className="text-xs font-bold text-[#0F172A] block truncate">
                                                {telemetry.latest_analysis.filename}
                                            </span>
                                            {telemetry.latest_analysis.completed_at && (
                                                <span className="text-[11px] text-[#475569] block mt-0.5">
                                                    {telemetry.latest_analysis.completed_at}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-baseline justify-between pt-2 border-t border-[#E2E8F0]">
                                            <span className="text-xs text-[#475569]">
                                                Skor Overall
                                            </span>
                                            <span className="font-mono text-base font-bold text-[#1D4ED8]">
                                                {telemetry.latest_analysis.overall_score}/100
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-1.5 pt-1">
                                            <Link
                                                href={`/analyses/${telemetry.latest_analysis.id}`}
                                                className="inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE] text-xs font-semibold hover:bg-[#DBEAFE] transition-colors"
                                            >
                                                Inspeksi Dossier
                                            </Link>
                                            <a
                                                href={`/analyses/${telemetry.latest_analysis.id}/report`}
                                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-white text-[#0F172A] border border-[#CBD5E1] text-xs font-medium hover:bg-[#F1F5F9] transition-colors"
                                            >
                                                <Download className="w-3.5 h-3.5" aria-hidden={true} />
                                                <span>Ekspor PDF A4</span>
                                            </a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <p className="text-xs text-[#475569] leading-relaxed">
                                            Belum ada CV yang selesai dievaluasi di database lokal.
                                        </p>
                                        <Link
                                            href="/analyzer"
                                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE] text-xs font-semibold hover:bg-[#DBEAFE] transition-colors"
                                        >
                                            <Upload className="w-3.5 h-3.5" aria-hidden={true} />
                                            <span>Unggah CV Pertama</span>
                                        </Link>
                                    </div>
                                )}
                            </div>

                            {/* Latest Job Match Card */}
                            <div className="rounded-xl bg-white border border-[#CBD5E1] p-4 space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                                        Job Match Terakhir
                                    </span>
                                    <Briefcase className="w-4 h-4 text-[#1D4ED8]" aria-hidden={true} />
                                </div>
                                {telemetry?.latest_match ? (
                                    <div className="space-y-2">
                                        <span className="text-xs font-bold text-[#0F172A] block truncate">
                                            {telemetry.latest_match.job_title}
                                        </span>
                                        <div className="flex items-baseline justify-between">
                                            <span className="text-xs text-[#475569]">
                                                Kecocokan
                                            </span>
                                            <span className="font-mono text-sm font-bold text-[#15803D]">
                                                {telemetry.latest_match.match_score}%
                                            </span>
                                        </div>
                                        <Link
                                            href={`/job-matching?match_id=${telemetry.latest_match.id}`}
                                            className="w-full inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] text-xs font-semibold hover:bg-[#F1F5F9] transition-colors"
                                        >
                                            Lihat Detail Match
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <p className="text-xs text-[#475569] leading-relaxed">
                                            Belum ada simulasi pencocokan lowongan kerja.
                                        </p>
                                        <Link
                                            href="/job-matching"
                                            className="w-full inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] text-xs font-semibold hover:bg-[#F1F5F9] transition-colors"
                                        >
                                            Buka Job Matching
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </aside>

                        {/* Center Main Workspace */}
                        <main id="main-workspace" className="xl:col-span-8 min-w-0">
                            {children}
                        </main>

                        {/* Right Wing: Live Telemetry & 8-Rubric Standard Reference */}
                        <aside
                            aria-label="Telemetri Workspace & Standar Rubrik"
                            className="hidden xl:flex xl:col-span-2 flex-col gap-4 sticky top-6"
                        >
                            {/* Local Telemetry Card */}
                            <div className="rounded-xl bg-white border border-[#CBD5E1] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                                        Telemetri Lokal
                                    </span>
                                    {telemetry?.gemini_configured ? (
                                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#15803D]">
                                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden={true} />
                                            <span>AI Siap</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#B45309]">
                                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden={true} />
                                            <span>API Key Kosong</span>
                                        </span>
                                    )}
                                </div>

                                <dl className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                        <dt className="text-[11px] text-[#475569]">File PDF</dt>
                                        <dd className="font-mono text-base font-bold text-[#0F172A] mt-0.5">
                                            {telemetry?.total_documents ?? 0}
                                        </dd>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                        <dt className="text-[11px] text-[#475569]">Evaluasi</dt>
                                        <dd className="font-mono text-base font-bold text-[#0F172A] mt-0.5">
                                            {telemetry?.completed_analyses ?? 0}
                                        </dd>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                        <dt className="text-[11px] text-[#475569]">Skor Puncak</dt>
                                        <dd className="font-mono text-base font-bold text-[#1D4ED8] mt-0.5">
                                            {telemetry?.highest_score !== null &&
                                            telemetry?.highest_score !== undefined
                                                ? telemetry.highest_score
                                                : '-'}
                                        </dd>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                                        <dt className="text-[11px] text-[#475569]">Job Match</dt>
                                        <dd className="font-mono text-base font-bold text-[#0F172A] mt-0.5">
                                            {telemetry?.total_job_matches ?? 0}
                                        </dd>
                                    </div>
                                </dl>

                                <Link
                                    href="/settings"
                                    className="w-full inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#F8FAFC] text-[#0F172A] border border-[#CBD5E1] text-xs font-semibold hover:bg-[#F1F5F9] transition-colors"
                                >
                                    Status Sistem & Log AI
                                </Link>
                            </div>

                            {/* 8 Weighted Rubric Standard Matrix */}
                            <div className="rounded-xl bg-[#0F172A] text-white border border-[#1E293B] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#93C5FD]">
                                        Standar 8 Rubrik ATS
                                    </span>
                                    <Layers className="w-4 h-4 text-[#93C5FD]" aria-hidden={true} />
                                </div>
                                <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                                    Bobot penilaian baku untuk kalkulasi skor CV keseluruhan (100%):
                                </p>
                                <ul className="space-y-2 text-xs">
                                    {RUBRIC_WEIGHTS.map((rubric) => (
                                        <li key={rubric.name} className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[#CBD5E1] truncate pr-2">
                                                    {rubric.name}
                                                </span>
                                                <span className="font-mono text-[11px] font-bold text-white shrink-0">
                                                    {rubric.weight}%
                                                </span>
                                            </div>
                                            <div className="w-full h-1.5 rounded-full bg-[#1E293B] overflow-hidden">
                                                <div
                                                    style={{ width: `${rubric.weight * 5}%` }}
                                                    className="h-full rounded-full bg-[#3B82F6]"
                                                />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href="/history"
                                    className="w-full inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#1E293B] text-white border border-[#64748B] text-xs font-semibold hover:bg-[#334155] transition-colors"
                                >
                                    Komparasi Skor Riwayat
                                </Link>
                            </div>
                        </aside>
                    </div>
                </div>

                <footer className="bg-white border-t border-[#CBD5E1] px-3 py-4 sm:px-4 lg:px-5 text-xs text-[#475569]">
                    <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <span>
                            Asisstent CVsion v2.0.0 • Single-User Local AI Career Workspace
                        </span>
                        <div className="flex flex-wrap items-center gap-5 font-medium">
                            <Link href="/analyzer" className="hover:text-[#0F172A] underline">
                                CV Analyzer
                            </Link>
                            <Link href="/job-matching" className="hover:text-[#0F172A] underline">
                                Job Matching
                            </Link>
                            <Link href="/history" className="hover:text-[#0F172A] underline">
                                Riwayat & Komparasi
                            </Link>
                            <Link href="/settings" className="hover:text-[#0F172A] underline">
                                Status Sistem
                            </Link>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}
