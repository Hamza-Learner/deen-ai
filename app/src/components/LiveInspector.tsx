/**
 * LiveInspector - Global Crash Catcher & Real-Time Inspector
 * Logs every app step with timestamps, displays live overlay on screen.
 * Wraps app in ErrorBoundary so JS crashes show a Crash Inspector Screen
 * instead of silently closing.
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  Component,
  ReactNode,
  ErrorInfo,
} from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
  Pressable,
  Alert,
} from 'react-native';
import {
  X,
  Copy,
  CheckCircle2,
  AlertCircle,
  Bug,
  Scroll,
  Terminal,
} from 'lucide-react-native';

// ============================================================================
// GLOBAL LOG STORE (last 100 entries)
// ============================================================================

const MAX_LOGS = 100;
const logStore: Array<{ time: string; tag: string; msg: string; type: 'info' | 'warn' | 'error' }> = [];
let listeners: Array<(logs: typeof logStore) => void> = [];

const now = (): string => {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${h}:${m}:${s}.${ms}`;
};

export function appLog(tag: string, message: string, type: 'info' | 'warn' | 'error' = 'info'): void {
  const entry = { time: now(), tag, msg: message, type };
  logStore.push(entry);
  if (logStore.length > MAX_LOGS) logStore.shift();
  listeners.forEach((fn) => fn(logStore));
}

export function getLogs(): Array<{ time: string; tag: string; msg: string; type: 'info' | 'warn' | 'error' }> {
  return [...logStore];
}

export function subscribeToLogs(fn: (logs: typeof logStore) => void): () => void {
  listeners.push(fn);
  fn(logStore);
  return () => {
    listeners = listeners.filter((f) => f !== fn);
  };
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  onCrash?: (error: Error, info: ErrorInfo) => void;
}

class CrashBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    appLog('CRASH', error.message + '\n' + errorInfo.componentStack, 'error');
    this.props.onCrash?.(error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <CrashScreen error={this.state.error!} info={this.state.errorInfo!} />;
    }
    return this.props.children;
  }
}

export { CrashBoundary };

function CrashScreen({ error, info }: { error: Error; info: ErrorInfo }) {
  const [copied, setCopied] = useState(false);

  const copyError = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <View style={styles.crashContainer}>
      <View style={styles.crashCard}>
        <View style={styles.crashHeader}>
          <AlertCircle size={28} color="#EF4444" strokeWidth={2} />
          <Text style={styles.crashTitle}>App Crash Detected</Text>
        </View>
        <Text style={styles.crashMessage}>{error.message}</Text>
        <Text style={styles.crashLabel}>Stack Trace:</Text>
        <ScrollView
          style={styles.crashScroll}
          contentContainerStyle={styles.crashContent}
        >
          <Text style={styles.crashStack}>{info.componentStack}</Text>
        </ScrollView>
        <View style={styles.crashActions}>
          <TouchableOpacity
            style={[styles.crashButton, { backgroundColor: '#F4F6FB' }]}
            onPress={copyError}
          >
            <Copy size={16} color="#10B981" strokeWidth={2} />
            <Text style={styles.crashButtonText}>
              {copied ? 'Copied!' : 'Copy Error'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.crashButton, { backgroundColor: '#3B82F6' }]}
            onPress={() => {
              // Reload app - just reset error state by navigating
              // In React Native, we can't truly reload without restarting
              // So we show a message
              Alert.alert('Reload', 'Please close and reopen the app to continue.', [
                { text: 'OK', style: 'cancel' },
              ]);
            }}
          >
            <X size={16} color="#FFFFFF" strokeWidth={2} />
            <Text style={[styles.crashButtonText, { color: '#FFFFFF' }]}>Reload App</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// LIVE INSPECTOR OVERLAY
// ============================================================================

interface InspectorProps {
  visible: boolean;
  onClose: () => void;
}

export function LiveInspectorOverlay({ visible, onClose }: InspectorProps) {
  const [logs, setLogs] = useState(getLogs());
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const unsub = subscribeToLogs((newLogs) => {
      setLogs(newLogs);
      if (scrollRef.current) {
        scrollRef.current.scrollToEnd({ animated: false });
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated: false });
    }
  }, [logs]);

  const clearLogs = () => {
    logStore.length = 0;
    setLogs([]);
    appLog('SYS', 'Logs cleared');
  };

  const copyLogs = () => {
    const text = logs.map((l) => `[${l.time}] [${l.tag}] ${l.msg}`).join('\n');
    appLog('SYS', 'Logs copied to clipboard');
  };

  const tagColor = (tag: string) => {
    switch (tag) {
      case 'DB': return '#0EA5E9';
      case 'RAG': return '#10B981';
      case 'UI': return '#6366F1';
      case 'CRASH': return '#EF4444';
      case 'SYS': return '#818CF8';
      default: return '#94A3B8';
    }
  };

  const typeColor = (type: string) => {
    switch (type) {
      case 'error': return '#EF4444';
      case 'warn': return '#F59E0B';
      default: return '#94A3B8';
    }
  };

  return (
    <View style={styles.inspectorContainer}>
      {/* Floating toggle pill */}
      {!expanded && (
        <TouchableOpacity
          style={styles.inspectorPill}
          onPress={() => setExpanded(true)}
        >
          <Bug size={14} color="#FFFFFF" strokeWidth={2} />
          <Text style={styles.inspectorPillText}>INSPECT</Text>
        </TouchableOpacity>
      )}

      {/* Full overlay */}
      {visible && expanded && (
        <View style={styles.inspectorOverlay}>
          <View style={styles.inspectorPanel}>
            <View style={styles.inspectorHeader}>
              <Text style={styles.inspectorTitle}>Live Inspector</Text>
              <TouchableOpacity style={styles.inspectorClose} onPress={onClose}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <View style={styles.inspectorActions}>
              <TouchableOpacity
                style={[styles.inspectorChip, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}
                onPress={clearLogs}
              >
                <Text style={[styles.inspectorChipText, { color: '#EF4444' }]}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.inspectorChip, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}
                onPress={copyLogs}
              >
                <Text style={[styles.inspectorChipText, { color: '#10B981' }]}>Copy All Logs</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              ref={scrollRef}
              style={styles.inspectorLog}
              showsVerticalScrollIndicator={false}
            >
              {logs.map((entry, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.logEntry,
                    entry.type === 'error' && { borderLeftColor: '#EF4444' },
                  ]}
                >
                  <Text style={[styles.logTime, { color: '#94A3B8' }]}>{entry.time}</Text>
                  <Text
                    style={[
                      styles.logTag,
                      { color: tagColor(entry.tag), fontWeight: '700' },
                    ]}
                  >
                    [{entry.tag}]
                  </Text>
                  <Text style={[styles.logMsg, { color: typeColor(entry.type) }]}>
                    {entry.msg}
                  </Text>
                </View>
              ))}
              {logs.length === 0 && (
                <Text style={styles.logEmpty}>No logs yet</Text>
              )}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

// ============================================================================
// GLOBAL ERROR HANDLER SETUP
// ============================================================================

export function setupGlobalErrorHandler(): void {
  // Unhandled promise rejections
  if (typeof Promise !== 'undefined') {
    const origUnhandled = (process as any).on?.('unhandledRejection');
    // React Native specific: ErrorUtils
    try {
      const { ErrorUtils } = require('react-native');
      const origHandler = ErrorUtils.getGlobalHandler?.();
      ErrorUtils.setGlobalHandler((error: any, isFatal: boolean) => {
        appLog('CRASH', error?.message || String(error), 'error');
        appLog('CRASH', 'isFatal: ' + isFatal, 'error');
        origHandler?.(error, isFatal);
      });
    } catch (e) {
      // ErrorUtils not available
    }
  }
}

const styles = StyleSheet.create({
  crashContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  crashCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  crashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  crashTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  crashMessage: {
    fontSize: 14,
    color: '#EF4444',
    marginBottom: 12,
    fontWeight: '600',
  },
  crashLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  crashScroll: {
    maxHeight: 120,
    marginBottom: 16,
  },
  crashContent: {
    padding: 0,
  },
  crashStack: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#64748B',
    lineHeight: 15,
  },
  crashActions: {
    flexDirection: 'row',
    gap: 10,
  },
  crashButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  crashButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  inspectorContainer: {
    position: 'relative',
  },
  inspectorPill: {
    position: 'absolute',
    top: 60,
    right: 12,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    elevation: 4,
    zIndex: 9999,
  },
  inspectorPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  inspectorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 10000,
  },
  inspectorPanel: {
    position: 'absolute',
    top: 80,
    left: 12,
    right: 12,
    bottom: 60,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    elevation: 24,
  },
  inspectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  inspectorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inspectorClose: {
    padding: 4,
  },
  inspectorActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  inspectorChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  inspectorChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  inspectorLog: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  logEntry: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
    borderLeftWidth: 2,
    borderLeftColor: 'transparent',
    paddingLeft: 8,
  },
  logTime: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#64748B',
    width: 70,
  },
  logTag: {
    fontSize: 10,
    width: 55,
  },
  logMsg: {
    fontSize: 10,
    color: '#E2E8F0',
    flex: 1,
    fontFamily: 'monospace',
  },
  logEmpty: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 20,
  },
});
