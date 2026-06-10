import React, { Component, type ErrorInfo, type ReactNode } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

interface Props {
  children: ReactNode;
  /** Optional fallback component */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

/**
 * Global Error Boundary component that catches unhandled JavaScript errors
 * and displays a friendly error screen instead of crashing the app.
 *
 * Usage:
 * ```tsx
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error for debugging
    console.error("[ErrorBoundary] Uncaught error:", error);
    console.error("[ErrorBoundary] Component stack:", errorInfo.componentStack);

    this.setState({ errorInfo });
  }

  handleRestart = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <View style={styles.content}>
            {/* Error Icon */}
            <View style={styles.iconContainer}>
              <MaterialIcons name="error-outline" size={64} color="#8B5CF6" />
            </View>

            {/* Error Title */}
            <Text style={styles.title}>哎呀，出了點問題</Text>

            {/* Error Description */}
            <Text style={styles.description}>
              應用程式發生了未預期的錯誤。{"\n"}
              請嘗試重新載入，如果問題持續發生，{"\n"}
              請聯繫客服協助處理。
            </Text>

            {/* Restart Button */}
            <TouchableOpacity
              style={styles.restartButton}
              onPress={this.handleRestart}
              activeOpacity={0.8}
            >
              <MaterialIcons name="refresh" size={20} color="#FFFFFF" />
              <Text style={styles.restartButtonText}>重新載入</Text>
            </TouchableOpacity>

            {/* Show Details Toggle */}
            <TouchableOpacity
              style={styles.detailsToggle}
              onPress={this.toggleDetails}
              activeOpacity={0.7}
            >
              <Text style={styles.detailsToggleText}>
                {this.state.showDetails ? "隱藏錯誤詳情" : "查看錯誤詳情"}
              </Text>
              <MaterialIcons
                name={this.state.showDetails ? "expand-less" : "expand-more"}
                size={18}
                color="#9CA3AF"
              />
            </TouchableOpacity>

            {/* Error Details */}
            {this.state.showDetails && (
              <ScrollView style={styles.detailsContainer} nestedScrollEnabled>
                <Text style={styles.detailsTitle}>錯誤訊息：</Text>
                <Text style={styles.detailsText}>
                  {this.state.error?.message || "未知錯誤"}
                </Text>

                {this.state.error?.stack && (
                  <>
                    <Text style={styles.detailsTitle}>堆疊追蹤：</Text>
                    <Text style={styles.detailsText}>
                      {this.state.error.stack.slice(0, 500)}
                    </Text>
                  </>
                )}

                {this.state.errorInfo?.componentStack && (
                  <>
                    <Text style={styles.detailsTitle}>組件堆疊：</Text>
                    <Text style={styles.detailsText}>
                      {this.state.errorInfo.componentStack.slice(0, 500)}
                    </Text>
                  </>
                )}
              </ScrollView>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              如需協助，請聯繫 LINE 官方客服
            </Text>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    maxWidth: 400,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F3E8FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 12,
    textAlign: "center",
  },
  description: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
  },
  restartButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#8B5CF6",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    shadowColor: "#8B5CF6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  restartButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  detailsToggle: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    gap: 4,
  },
  detailsToggleText: {
    fontSize: 13,
    color: "#9CA3AF",
  },
  detailsContainer: {
    marginTop: 16,
    width: "100%",
    maxHeight: 200,
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  detailsTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4B5563",
    marginBottom: 4,
    marginTop: 8,
  },
  detailsText: {
    fontSize: 11,
    color: "#6B7280",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    lineHeight: 16,
  },
  footer: {
    paddingTop: 16,
  },
  footerText: {
    fontSize: 12,
    color: "#9CA3AF",
    textAlign: "center",
  },
});
