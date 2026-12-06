import { keys } from "@kipivo/client/react";
import { saveDownloadedFile } from "@kipivo/diff/attachments";
import { useAction } from "@kipivo/diff/shared";
import { useTranslations } from "@kipivo/i18n";
import type { RpcOutput } from "@kipivo/protocol";
import {
  AlertDialog,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  useToast,
} from "@kipivo/ui";
import {
  Copy01Icon,
  Delete02Icon,
  Download01Icon,
  Icon,
  MoreHorizontalCircle01Icon,
} from "@kipivo/ui/icons";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useHost } from "../host";
import { useConsole } from "./context";

type Item = RpcOutput["files"]["list"]["items"][number];

export function useLibraryFileActions(workspaceId: string, file: Item) {
  const { client } = useConsole();
  const { copyText } = useHost();
  const t = useTranslations("app");
  const toast = useToast();
  const cache = useQueryClient();
  const removeAction = useAction();
  const [downloading, setDownloading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function download() {
    if (downloading) return;
    setDownloading(true);
    try {
      const response = await client.files.download(file.id);
      saveDownloadedFile(await response.blob(), file.filename);
    } catch {
      toast({ kind: "error", title: t("attachmentUnavailable") });
    } finally {
      setDownloading(false);
    }
  }

  async function copyDigest() {
    try {
      if (copyText) await copyText(file.sha256);
      else await navigator.clipboard.writeText(file.sha256);
      toast({ title: t("copySucceeded") });
    } catch {
      toast({ kind: "error", title: t("copyFailed") });
    }
  }

  async function remove() {
    await removeAction.perform(async () => {
      await client.rpc.files.delete({ workspaceId, fileId: file.id });
      await cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      setConfirmOpen(false);
    });
  }

  return {
    downloading,
    removing: removeAction.pending,
    removeError: removeAction.error !== null,
    confirmOpen,
    setConfirmOpen,
    download,
    copyDigest,
    remove,
  };
}

export function FileActions({
  file,
  actions,
}: {
  file: Item;
  actions: ReturnType<typeof useLibraryFileActions>;
}) {
  const t = useTranslations("app");
  return (
    <>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          size="sm"
          variant="ghost"
          className="size-8 px-0 text-muted-foreground hover:text-foreground"
          aria-label={t("attachmentDownload", { name: file.filename })}
          title={t("attachmentDownload", { name: file.filename })}
          disabled={actions.downloading}
          onClick={() => void actions.download()}
        >
          <Icon icon={Download01Icon} size={15} aria-hidden />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                size="sm"
                variant="ghost"
                className="size-8 px-0 text-muted-foreground hover:text-foreground"
                aria-label={file.filename}
              >
                <Icon icon={MoreHorizontalCircle01Icon} size={16} aria-hidden />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => void actions.download()}>
              <Icon icon={Download01Icon} size={15} aria-hidden />
              {t("attachmentDownload", { name: file.filename })}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void actions.copyDigest()}>
              <Icon icon={Copy01Icon} size={15} aria-hidden />
              {t("fileLibraryCopyDigest")}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem
              className="text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"
              onClick={() => actions.setConfirmOpen(true)}
            >
              <Icon icon={Delete02Icon} size={15} aria-hidden />
              {t("fileLibraryDelete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog
        title={t("fileLibraryDelete")}
        description={t("fileLibraryDeleteConfirm", { name: file.filename })}
        open={actions.confirmOpen}
        onOpenChange={(open) => {
          if (!actions.removing) actions.setConfirmOpen(open);
        }}
      >
        {actions.removeError && (
          <p role="alert" className="text-sm text-destructive">
            {t("fileLibraryDeleteFailed")}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={actions.removing}
            onClick={() => actions.setConfirmOpen(false)}
          >
            {t("fileLibraryCancel")}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            disabled={actions.removing}
            onClick={() => void actions.remove()}
          >
            {t("fileLibraryDelete")}
          </Button>
        </div>
      </AlertDialog>
    </>
  );
}
