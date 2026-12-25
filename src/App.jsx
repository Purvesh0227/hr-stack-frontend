import AppRoutes from "./routes";
import { NotificationProvider } from "./contexts/NotificationContext";
import {
    NotificationCenterProvider
} from "./contexts/NotificationCenterContext";
import { BrandingProvider } from "./contexts/BrandingContext";
import PwaInstallPrompt from "./components/common/PwaInstallPrompt";

import "./App.css";

function App() {
    return (
        <BrandingProvider>
            <NotificationProvider>
                <NotificationCenterProvider>
                    <AppRoutes />
                    <PwaInstallPrompt />
                </NotificationCenterProvider>
            </NotificationProvider>
        </BrandingProvider>
    );
}

export default App;