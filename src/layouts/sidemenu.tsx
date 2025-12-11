import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useSidebar } from '../contexts/SidebarContext';
import logo from '../assets/images/background/jared-removebg-preview.png';

interface MenuItem {
    id: string;
    path: string;
    label: string;
    icon: string;
}

interface MenuCategory {
    category: string;
    items: MenuItem[];
}

type MenuItemConfig = MenuItem | MenuCategory;

function Sidemenu() {
    const [hovered, setHovered] = useState<string | null>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isSidebarCollapsed } = useSidebar();
    const location = useLocation();

    const menuItemStyle = {
        display: 'flex',
        alignItems: 'center',
        padding: '8px 12px',
        borderRadius: '5px',
        textDecoration: 'none',
        color: '#fff',
        transition: 'all 0.3s ease',
        fontSize: '14px',
    };

    // Hover effect styles
    const hoverEffect = {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        color: '#fff',
        transform: 'scale(1.05)',
    };

    // Active state styles
    const activeEffect = {
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        color: '#fff',
        fontWeight: '600',
        boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
    };

    // Helper function to check if a path is active
    const isActive = (path: string) => {
        if (path === '/dashboard') {
            return location.pathname === '/dashboard';
        }
        return location.pathname.startsWith(path);
    };

    // Menu items configuration
    const menuItems: MenuItemConfig[] = [
        { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
        {
            category: 'Inventory Management',
            items: [
                { id: 'inventory', path: '/inventory', label: 'Inventory', icon: 'bi-boxes' },
                { id: 'customerPurchased', path: '/customerpurchased', label: 'Customer List', icon: 'bi-receipt' },
                { id: 'damageProducts', path: '/damageproducts', label: 'Damaged Products', icon: 'bi-layout-wtf' },
                { id: 'activitylogs', path: '/activitylogs', label: 'Activity Logs', icon: 'bi-clipboard-data' },
                { id: 'reports', path: '/reports', label: 'Reports', icon: 'bi-newspaper' },
            ]
        }
    ];

    const renderMenuItem = (item: MenuItem) => (
        <li
            key={item.id}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
                ...menuItemStyle,
                ...(hovered === item.id && hoverEffect),
                ...(isActive(item.path) && activeEffect)
            }}
            onClick={() => setIsMobileMenuOpen(false)}
            title={isSidebarCollapsed ? item.label : ''}
        >
            <Link
                to={item.path}
                className={`side-menu__item ${(isSidebarCollapsed && !isMobileMenuOpen) ? 'flex flex-col items-center justify-center' : 'flex items-center gap-2'}`}
                style={{
                    color: 'inherit',
                    width: '100%',
                    padding: (isSidebarCollapsed && !isMobileMenuOpen) ? '12px 0' : undefined
                }}
            >
                <i
                    className={`side-menu__icon bi ${item.icon}`}
                    style={{
                        color: '#fff',
                        fontSize: (isSidebarCollapsed && !isMobileMenuOpen) ? '24px' : '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                />
                {(!isSidebarCollapsed || isMobileMenuOpen) && (
                    <span className="side-menu__label text-sm sm:text-base" style={{ color: 'inherit' }}>
                        {item.label}
                    </span>
                )}
            </Link>
        </li>
    );

    return (
        <>
            {/* Mobile Burger Menu Button */}
            <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden fixed top-4 left-4 z-[60] p-2 text-white transition-colors hover:bg-white/10 rounded-lg"
                aria-label="Toggle menu"
            >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {/* Overlay for mobile */}
            {isMobileMenuOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-[45]"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`app-sidebar fixed lg:static inset-y-0 left-0 z-50 transform transition-all duration-300 ease-in-out ${
                    isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                } ${isSidebarCollapsed ? 'sidebar-collapsed lg:w-20' : 'lg:w-64'}`}
                id="sidebar"
                style={{
                    backgroundColor: '#202947',
                    maxWidth: isMobileMenuOpen ? '16rem' : (isSidebarCollapsed ? '5rem' : '16rem'),
                    width: isMobileMenuOpen ? '16rem' : isSidebarCollapsed ? '5rem' : '16rem'
                }}
            >

                {/* Logo Header */}
                <div
                    style={{
                        padding: '8px 10px 4px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                    }}
                >
                    {(!isSidebarCollapsed || isMobileMenuOpen) && (
                        <img
                            src={logo}
                            alt="JARED Construction Supplies"
                            style={{
                                maxHeight: '50px',
                                width: 'auto',
                                height: 'auto',
                            }}
                        />
                    )}
                </div>

                <nav className="main-menu-container nav nav-pills flex-col sub-open">
                    <ul className="main-menu" style={{ padding: '8px' }}>
                        {menuItems.map((item, index) => {
                            if ('category' in item) {
                                return (
                                    <li key={`category-${index}`} className="slide__category" style={{ padding: '8px 12px', marginTop: '8px' }}>
                                        {(!isSidebarCollapsed || isMobileMenuOpen) && (
                                            <span className="category-name text-xs sm:text-sm font-semibold" style={{ color: '#FFD700' }}>
                                                {item.category}
                                            </span>
                                        )}
                                    </li>
                                );
                            }

                            return renderMenuItem(item);
                        })}

                        {/* Render inventory management items */}
                        {menuItems
                            .filter((item): item is MenuCategory => 'category' in item)
                            .flatMap(category => category.items)
                            .map(renderMenuItem)}
                    </ul>
                </nav>
            </aside>
        </>
    );
}

export default Sidemenu;