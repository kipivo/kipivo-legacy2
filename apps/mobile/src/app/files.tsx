import { useTranslations } from "@kipivo/i18n";
import { Folder01Icon, Tick02Icon } from "@kipivo/icons";
import { keys } from "@kipivo/client/react";
import type { RpcInput, RpcOutput } from "@kipivo/protocol";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import { Attachment } from "../attachments";
import { useSession } from "../session";
import {
  Action,
  Body,
  EmptyState,
  GroupedCard,
  GroupedRow,
  LoadError,
  Pending,
  Screen,
  Section,
} from "../ui";

type Item = RpcOutput["files"]["list"]["items"][number];
type Kind = RpcInput["files"]["list"]["kind"];
const filters = [
  [undefined, "all", "fileLibraryAll"],
  ["attachment", "attachment", "fileLibraryAttachment"],
  ["artifact_blob", "artifact_blob", "fileLibraryArtifact"],
  ["preview_asset", "preview_asset", "fileLibraryPreview"],
] as const;

export default function Files() {
  const { client, workspaceId } = useSession();
  const t = useTranslations("app");
  const cache = useQueryClient();
  const [selected, setSelected] = useState<string>();
  const [kind, setKind] = useState<Kind>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const query = useInfiniteQuery({
    queryKey: [...keys.fileLibrary(workspaceId), kind],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      client.rpc.files.list({ workspaceId, cursor: pageParam ?? undefined, kind }, { signal }),
    getNextPageParam: (page) => page.nextCursor,
  });
  const items = query.data?.pages.flatMap(({ items }) => items) ?? [];
  const detail = items.find(({ id }) => id === selected);

  function requestDelete(file: Item) {
    Alert.alert(t("fileLibraryDelete"), t("fileLibraryDeleteConfirm", { name: file.filename }), [
      { text: t("fileLibraryCancel"), style: "cancel" },
      {
        text: t("fileLibraryDelete"),
        style: "destructive",
        onPress: () => void remove(file.id),
      },
    ]);
  }
  async function remove(fileId: string) {
    setBusy(true);
    setFailed(false);
    try {
      await client.rpc.files.delete({ workspaceId, fileId });
      setSelected(undefined);
      await cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <GroupedCard>
        {filters.map(([value, key, title]) => (
          <GroupedRow
            key={key}
            title={t(title)}
            icon={value === kind ? Tick02Icon : Folder01Icon}
            onPress={() => {
              setKind(value);
              setSelected(undefined);
              setFailed(false);
            }}
          />
        ))}
      </GroupedCard>
      {query.isPending ? (
        <Pending />
      ) : query.isError ? (
        <LoadError retry={query.refetch} />
      ) : items.length > 0 ? (
        <GroupedCard title={t("fileLibraryTitle")}>
          {items.map((file) => (
            <GroupedRow
              key={file.id}
              title={file.filename}
              detail={file.mimeType}
              icon={Folder01Icon}
              onPress={() => {
                setSelected(file.id);
                setFailed(false);
              }}
            />
          ))}
        </GroupedCard>
      ) : (
        <EmptyState title={t("fileLibraryEmpty")} />
      )}
      {detail && (
        <Section title={t("fileLibraryDetails")}>
          <Attachment key={detail.id} id={detail.id} entry={detail} />
          <Body tone="muted">
            {t("fileLibraryDigest")} {detail.sha256}
          </Body>
          <Action
            label={t("fileLibraryDelete")}
            kind="secondary"
            disabled={busy}
            onPress={() => requestDelete(detail)}
          />
          {failed && <Body tone="danger">{t("fileLibraryDeleteFailed")}</Body>}
        </Section>
      )}
      {query.hasNextPage && (
        <Action
          label={t("fileLibraryMore")}
          kind="secondary"
          disabled={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        />
      )}
    </Screen>
  );
}
