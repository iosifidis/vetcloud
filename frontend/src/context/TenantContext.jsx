import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const TenantContext = createContext(null);

export const TenantProvider = ({ children }) => {
    const [tenantSettings, setTenantSettings] = useState({
        clinicName: '',
        primaryColor: '#3b82f6',
        secondaryColor: '#1e40af',
        logoUrl: '',
        enabledModules: ['appointments', 'clients', 'patients', 'records', 'users']
    });
    const [loading, setLoading] = useState(true);
    const [error] = useState(null);

    const fetchSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/settings/public');
            
            if (response.data) {
                setTenantSettings(response.data);
                applyTheme(response.data);
            }
        } catch (err) {
            console.error("Failed to load tenant settings:", err);
            // Default to empty state but do not crash on single-clinic development if not seeded
            setTenantSettings({
                clinicName: 'VetCloud',
                primaryColor: '#3b82f6',
                secondaryColor: '#1e40af',
                logoUrl: '',
                enabledModules: ['appointments', 'clients', 'patients', 'records', 'users'],
                oidcEnabled: false
            });
        } finally {
            setLoading(false);
        }
    }, []);

    const applyTheme = (settings) => {
        const root = document.documentElement;
        if (settings.primaryColor) {
            root.style.setProperty('--color-primary', settings.primaryColor);
        }
        if (settings.secondaryColor) {
            root.style.setProperty('--color-secondary', settings.secondaryColor);
        }
        if (settings.clinicName) {
            document.title = `${settings.clinicName} - VetCloud`;
        } else {
            document.title = `VetCloud`;
        }
    };

    // Update settings (called by the Admin from TenantSettingsPage)
    const updateSettings = (newSettings) => {
        setTenantSettings(newSettings);
        applyTheme(newSettings);
    };

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    // Helper to check if a module is enabled
    const isModuleEnabled = (moduleName) => {
        return tenantSettings.enabledModules.includes(moduleName);
    };

    const value = {
        settings: tenantSettings,
        loading,
        error,
        updateSettings,
        isModuleEnabled,
        fetchSettings
    };

    return (
        <TenantContext.Provider value={value}>
            {children}
        </TenantContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTenant = () => {
    const context = useContext(TenantContext);
    if (!context) {
        throw new Error('useTenant must be used within a TenantProvider');
    }
    return context;
};
