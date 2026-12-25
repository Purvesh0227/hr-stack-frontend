import { createContext, useContext, useEffect, useState } from "react";
import { getMyOrganization } from "../services/api";
import { readStorageItem } from "../utils/storage";

const BrandingContext = createContext(null);

const FALLBACK_BRANDING = {
    logoUrl: null,
    primaryColor: null,
    orgName: null
};

export function BrandingProvider({ children }) {
    const [branding, setBranding] = useState(FALLBACK_BRANDING);

    const applyBranding = (data) => {
        const colour = data?.primaryColor || null;
        const logoUrl = data?.logoUrl || null;
        const orgName = data?.name || null;

        setBranding({ logoUrl, primaryColor: colour, orgName });

        if (colour) {
            document.documentElement.style.setProperty("--accent-blue", colour);
            // make the primary button colour follow too (both themes)
            document.documentElement.style.setProperty("--bg-primary-btn", colour);
            document.documentElement.style.setProperty("--bg-primary-btn-hover", colour);
        } else {
            document.documentElement.style.removeProperty("--accent-blue");
            document.documentElement.style.removeProperty("--bg-primary-btn");
            document.documentElement.style.removeProperty("--bg-primary-btn-hover");
        }
    };

    const refreshBranding = async () => {
        const role = readStorageItem("role");
        if (role === "SYSTEM_ADMIN" || !role) {
            applyBranding(null);
            return;
        }
        try {
            const { data } = await getMyOrganization();
            applyBranding(data);
        } catch {
            applyBranding(null);
        }
    };

    useEffect(() => {
        refreshBranding();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <BrandingContext.Provider value={{ branding, refreshBranding }}>
            {children}
        </BrandingContext.Provider>
    );
}

export function useBranding() {
    const ctx = useContext(BrandingContext);
    if (ctx) return ctx;
    return {
        branding: FALLBACK_BRANDING,
        refreshBranding: () => {}
    };
}