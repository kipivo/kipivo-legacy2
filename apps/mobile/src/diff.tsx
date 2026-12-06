import { useTranslations } from "@kipivo/i18n";
import { parseUnifiedDiff, type UnifiedDiffFile } from "@kipivo/protocol";
import { Component, memo, useCallback, useMemo, useState, type ReactNode } from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DiffReader from "./diff-reader";
import { useTheme } from "./theme";
import { Action, Body, Row, Section } from "./ui";

const pageSize = 80;

export function Diff({
  content,
  onComment,
  truncated,
}: {
  content: string;
  truncated?: boolean;
  onComment?: (file: UnifiedDiffFile) => void;
}) {
  const t = useTranslations("app");
  const theme = useTheme();
  const files = useMemo(() => parseUnifiedDiff(content), [content]);
  const [selected, setSelected] = useState<number>();
  const [reading, setReading] = useState(false);
  const close = useCallback(() => setReading(false), []);
  const [page, setPage] = useState(0);
  const file = selected === undefined ? undefined : files[selected];
  if (!files.length) return <Body tone="muted">{t("reviewNoChanges")}</Body>;
  return (
    <Section title={t("mobileChangedFiles")}>
      {files.map((entry, index) => (
        <Row
          key={index}
          title={entry.newPath ?? entry.oldPath ?? t("reviewDiff")}
          detail={`+${entry.additions} / −${entry.deletions} · ${entry.hunks.length} ${t("mobileHunks")}`}
          expanded={selected === index}
          onPress={() => {
            setSelected(selected === index ? undefined : index);
            setPage(0);
          }}
        />
      ))}
      {file && (
        <View style={{ gap: 8 }}>
          <Action kind="secondary" label={t("mobileFullDiff")} onPress={() => setReading(true)} />
          {reading && <FileReader file={file} truncated={truncated} onClose={close} />}
          <ScrollView
            horizontal
            accessibilityLabel={t("reviewDiff")}
            style={{ backgroundColor: theme.panel, borderRadius: 8 }}
          >
            <View style={{ padding: 10 }}>
              {file.lines.slice(page * pageSize, (page + 1) * pageSize).map((line, index) => {
                const color =
                  line.kind === "hunk"
                    ? theme.accent
                    : line.kind === "addition"
                      ? theme.positive
                      : line.kind === "deletion"
                        ? theme.danger
                        : theme.ink;
                return (
                  <Text
                    key={index}
                    selectable
                    style={{ color, fontFamily: theme.mono, fontSize: 12, lineHeight: 19 }}
                  >
                    {onComment && (line.oldLine !== undefined || line.newLine !== undefined)
                      ? `${String(line.oldLine ?? " ").padStart(4)} ${String(line.newLine ?? " ").padStart(4)}  `
                      : ""}
                    {line.text || " "}
                  </Text>
                );
              })}
            </View>
          </ScrollView>
          {onComment && (file.oldPath || file.newPath) && (
            <Action
              kind="secondary"
              label={t("reviewAddComment")}
              onPress={() => onComment(file)}
            />
          )}
          {page > 0 && (
            <Action
              kind="secondary"
              label={t("mobilePrevious")}
              onPress={() => setPage(page - 1)}
            />
          )}
          {(page + 1) * pageSize < file.lines.length && (
            <Action kind="secondary" label={t("mobileNext")} onPress={() => setPage(page + 1)} />
          )}
        </View>
      )}
    </Section>
  );
}

const FileReader = memo(function FileReader({
  file,
  truncated,
  onClose,
}: {
  file: UnifiedDiffFile;
  truncated?: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("app");
  const theme = useTheme();
  return (
    <Modal onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.canvas }}>
        <Row title={file.newPath ?? file.oldPath ?? t("reviewDiff")} />
        {truncated && <Body>{t("reviewTruncatedBody")}</Body>}
        <ReaderBoundary fallback={<Body tone="muted">{t("reviewPreviewUnavailable")}</Body>}>
          <DiffReader
            file={file}
            colors={theme}
            labels={{
              previous: t("mobilePreviousHunk"),
              next: t("mobileNextHunk"),
              old: t("reviewOld"),
              after: t("reviewNew"),
              line: t("mobileDiffLine"),
              go: t("mobileJumpToLine"),
              omitted: t("mobileLineOmitted"),
            }}
          />
        </ReaderBoundary>
        <Action label={t("mobileClose")} onPress={onClose} />
      </SafeAreaView>
    </Modal>
  );
});

class ReaderBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
