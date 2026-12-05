import { lazy, Suspense, useEffect, useState } from 'react';
import { LoadingState } from '../components/common/LoadingState';
import { DashboardHeader } from '../components/layout/DashboardHeader';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { mockActuators } from '../data/mockData';
import { AutomationPanel } from '../features/automation/AutomationPanel';
import { ManualControl } from '../features/control/ManualControl';
import { SensorCards } from '../features/telemetry/SensorCards';
import { useDeviceStatus } from '../hooks/useDeviceStatus';
import { useManualControl } from '../hooks/useManualControl';
import { useTelemetry } from '../hooks/useTelemetry';
import { useTheme } from '../hooks/useTheme';

const SensorHistory = lazy(() => import('../features/telemetry/SensorHistory'));
const CONTROLS_VISIBLE_STORAGE_KEY = 'iot-smart-room.controls-visible';

function loadControlsVisible(): boolean {
  if (typeof window === 'undefined') return true;

  try {
    const storedValue = window.localStorage.getItem(CONTROLS_VISIBLE_STORAGE_KEY);
    if (storedValue === 'false') return false;
    if (storedValue === 'true') return true;
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }

  return true;
}

export default function App() {
  const [controlsVisible, setControlsVisible] = useState(loadControlsVisible);
  const { theme, toggleTheme } = useTheme();
  const { deviceStatus } = useDeviceStatus();
  const { telemetry, error: telemetryError } = useTelemetry();
  const { pending, error: controlError, setActuator, resumeAutomation } = useManualControl(deviceStatus);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONTROLS_VISIBLE_STORAGE_KEY, String(controlsVisible));
    } catch {
      // Keep the in-memory preference working if persistence is unavailable.
    }
  }, [controlsVisible]);

  return (
    <div className="min-h-screen bg-surface px-3 py-5 text-on-surface sm:px-5 lg:px-8 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px]">
        <DashboardHeader
          status={deviceStatus}
          controlsVisible={controlsVisible}
          onControlsVisibleChange={setControlsVisible}
          theme={theme}
          onThemeToggle={toggleTheme}
        />
        <DashboardLayout
          sidebar={controlsVisible ? (
            <>
              <ManualControl
                actuators={mockActuators}
                status={deviceStatus}
                pendingActuator={pending?.actuator ?? null}
                error={controlError}
                onChange={setActuator}
                onResumeAutomation={resumeAutomation}
              />
              <AutomationPanel />
            </>
          ) : undefined}
        >
          <SensorCards
            telemetry={telemetry}
            device={deviceStatus}
            telemetryError={telemetryError}
            controlsVisible={controlsVisible}
            offline={deviceStatus?.online === false}
          />
          <Suspense fallback={<LoadingState />}>
            <SensorHistory offline={deviceStatus?.online === false} />
          </Suspense>
        </DashboardLayout>
      </div>
    </div>
  );
}
