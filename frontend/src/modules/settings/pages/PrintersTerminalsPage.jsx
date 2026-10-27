import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import {
  Printer,
  Server,
  HardDrive,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  Sliders,
  ExternalLink,
  Wifi,
  Usb,
  Cpu,
  Trash2,
  Check
} from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

export default function PrintersTerminalsPage() {
  const navigate = useNavigate();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [terminals, setTerminals] = useState([
    { id: 'TERM-01', name: 'Counter 1 (Main Cashier)', outlet: 'Spice Route & Front Lobby', ip: '192.168.1.20', status: 'ONLINE', defaultPrinter: 'Cashier Thermal 80mm' },
    { id: 'TERM-02', name: 'Terminal 02 (Dine-In Tables)', outlet: 'Dining Hall AC Floor', ip: '192.168.1.22', status: 'ONLINE', defaultPrinter: 'Hot Kitchen KOT EPSON' },
    { id: 'TERM-03', name: 'Terminal 03 (Sanjeevani Rx)', outlet: 'Sanjeevani Pharmacy', ip: '192.168.1.24', status: 'ONLINE', defaultPrinter: 'Pharmacy Rx Slip Citizen' },
    { id: 'TERM-04', name: 'Terminal 04 (Front Desk PMS)', outlet: 'Hotel Reception', ip: '192.168.1.26', status: 'ONLINE', defaultPrinter: 'Front Desk A4 HP Laser' }
  ]);

  const [printers, setPrinters] = useState([
    {
      id: 'PRN-01',
      name: 'Hot Kitchen KOT Printer',
      model: 'EPSON TM-T88VI',
      type: 'Network TCP/IP',
      address: '192.168.1.150:9100',
      format: '80mm Roll',
      status: 'READY',
      cut: true,
      buzzer: true
    },
    {
      id: 'PRN-02',
      name: 'Beverage Bar & KOT Printer',
      model: 'TVS RP-3200 Plus',
      type: 'Network TCP/IP',
      address: '192.168.1.152:9100',
      format: '80mm Roll',
      status: 'LOW_PAPER',
      cut: true,
      buzzer: true
    },
    {
      id: 'PRN-03',
      name: 'Main Cashier Receipt Thermal',
      model: 'EPSON TM-T82III',
      type: 'USB Direct',
      address: 'USB001 / COM3',
      format: '80mm Roll',
      status: 'READY',
      cut: true,
      buzzer: false
    },
    {
      id: 'PRN-04',
      name: 'Front Desk Folio & A4 Laser',
      model: 'HP LaserJet Pro M404n',
      type: 'Network PCL',
      address: '192.168.1.160:9100',
      format: 'A4 Page',
      status: 'READY',
      cut: false,
      buzzer: false
    },
    {
      id: 'PRN-05',
      name: 'Pharmacy Label & Rx Slip',
      model: 'Citizen CL-E300',
      type: 'USB Direct',
      address: 'USB002',
      format: '58mm Roll',
      status: 'READY',
      cut: true,
      buzzer: false
    }
  ]);

  const [isPinging, setIsPinging] = useState(false);
  const [testPrintSuccess, setTestPrintSuccess] = useState('');

  const handlePingDevices = () => {
    setIsPinging(true);
    setTimeout(() => {
      setIsPinging(false);
      setTestPrintSuccess('All 5 hardware printers responded to ICMP ping (Mean latency: 4ms).');
      setTimeout(() => setTestPrintSuccess(''), 4000);
    }, 1500);
  };

  const handleTestPrint = (printerName) => {
    setTestPrintSuccess(`Test slip sent to ${printerName} successfully!`);
    setTimeout(() => setTestPrintSuccess(''), 3000);
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {testPrintSuccess && (
        <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-xs text-teal-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{testPrintSuccess}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20">
              Hardware Fleet Control
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-slate-400">Network Daemon: v2.8 Active</span>
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
            Hardware Terminals & Peripheral Printers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Map point-of-sale billing terminals, assign default printing devices, and manage network KOT printers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePingDevices}
            disabled={isPinging}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? 'animate-spin' : ''}`} />
            <span>Ping All Devices</span>
            <KeyHint combo="Alt+P" />
          </button>

          <button
            onClick={() => alert('New printer wizard opened')}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" />
            <span>Add Printer</span>
          </button>
        </div>
      </div>

      {/* Hardware Metrics Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center font-bold">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-slate-900 dark:text-white font-mono">4 / 4</span>
              <span className="text-[10px] text-emerald-500 font-bold">Ready</span>
            </div>
            <div className="text-[11px] text-slate-500">Online POS Terminals</div>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center font-bold">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-slate-900 dark:text-white font-mono">5</span>
              <span className="text-[10px] text-amber-500 font-bold">(1 Low Paper)</span>
            </div>
            <div className="text-[11px] text-slate-500">Mapped Printers</div>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-slate-900 dark:text-white font-mono">9100</span>
              <span className="text-[10px] text-slate-400">TCP RAW</span>
            </div>
            <div className="text-[11px] text-slate-500">KOT Spooler Port</div>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold text-emerald-500 font-mono">0.08s</span>
              <span className="text-[10px] text-emerald-400 font-bold">Sub-sec</span>
            </div>
            <div className="text-[11px] text-slate-500">Mean Print Latency</div>
          </div>
        </div>
      </div>

      {/* SECTION 1: Hardware Terminals Directory */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-teal-500" />
          <span>Point-of-Sale Hardware Terminals</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 border-b border-slate-200 dark:border-slate-800 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Terminal ID</th>
                <th className="py-2.5 px-3">Terminal Name</th>
                <th className="py-2.5 px-3">Outlet Section</th>
                <th className="py-2.5 px-3">IP Address</th>
                <th className="py-2.5 px-3">Assigned Slip Printer</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
              {terminals.map((term) => (
                <tr key={term.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{term.id}</td>
                  <td className="py-2.5 px-3 font-sans font-semibold text-slate-800 dark:text-slate-200">{term.name}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-500">{term.outlet}</td>
                  <td className="py-2.5 px-3 text-slate-400">{term.ip}</td>
                  <td className="py-2.5 px-3 font-sans text-teal-600 dark:text-teal-400 font-medium">{term.defaultPrinter}</td>
                  <td className="py-2.5 px-3 text-right">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-sans font-bold text-[10px]">
                      Online
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: Network Printers Fleet Directory */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Printer className="w-4 h-4 text-teal-500" />
          <span>Peripheral Printers & Kitchen KOT Spoolers</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {printers.map((prn) => (
            <div
              key={prn.id}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{prn.name}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">{prn.model}</span>
                  </div>

                  {prn.status === 'LOW_PAPER' ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-[10px] font-bold">
                      Low Paper
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 text-[10px] font-bold">
                      Ready
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 mt-3 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Protocol:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{prn.type}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Port / IP:</span>
                    <span className="font-mono text-teal-600 dark:text-teal-400">{prn.address}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Format:</span>
                    <span className="text-slate-700 dark:text-slate-300">{prn.format}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  {prn.cut && <span>Auto-cut</span>}
                  {prn.buzzer && <span>• KOT Chime</span>}
                </div>

                <button
                  onClick={() => handleTestPrint(prn.name)}
                  className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors"
                >
                  Test Slip
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
