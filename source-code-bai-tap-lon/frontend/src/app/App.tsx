import { lazy, Suspense } from 'react';
import { LoadingState } from '../components/common/LoadingState';
import { DashboardHeader } from '../components/layout/DashboardHeader';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SensorCards } from '../features/telemetry/SensorCards';
import { useDeviceStatus } from '../hooks/useDeviceStatus';
import { useTelemetry } from '../hooks/useTelemetry';

const SensorHistory = lazy(() => import('../features/telemetry/SensorHistory'));
export default function App() {
  const { deviceStatus } = useDeviceStatus();
  const { telemetry, error: telemetryError } = useTelemetry();
  return (
    <div className="min-h-screen bg-surface px-3 py-5 text-on-surface sm:px-5 lg:px-8 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px]">
        <DashboardHeader status={deviceStatus} />
        <DashboardLayout>
          <SensorCards telemetry={telemetry} telemetryError={telemetryError} />
          <Suspense fallback={<LoadingState />}>
            <SensorHistory />
          </Suspense>
        </DashboardLayout>
      </div>
    </div>
  );
}
