"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThumbsUp, ThumbsDown, MessageCircle, Send, Trash2 } from "lucide-react";
import { toggleVote, addComment, deleteComment } from "@/lib/actions/feedback";
import type { ActivityVoteSummary, ActivityCommentWithProfile } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";

interface Props {
  activityId: string;
  tripId: string;
  voteSummary: ActivityVoteSummary;
  comments: ActivityCommentWithProfile[];
  currentUserId: string;
}

export default function ActivityFeedback({
  activityId,
  tripId,
  voteSummary,
  comments,
  currentUserId,
}: Props) {
  const { t } = useTranslation();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleVote = (vote: boolean) => {
    startTransition(() => {
      toggleVote(activityId, vote, tripId);
    });
  };

  const handleAddComment = () => {
    const text = commentText.trim();
    if (!text) return;
    setCommentText("");
    startTransition(() => {
      addComment(activityId, text, tripId);
    });
  };

  const handleDeleteComment = (commentId: string) => {
    startTransition(() => {
      deleteComment(commentId, tripId);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  const userVote = voteSummary.user_vote;

  return (
    <div className="border-t border-border/50 px-5 py-2">
      {/* Vote buttons and comment toggle */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ${
            userVote === true
              ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30"
              : "text-muted-foreground"
          }`}
          onClick={() => handleVote(true)}
          disabled={isPending}
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          {voteSummary.interested}
        </Button>

        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ${
            userVote === false
              ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30"
              : "text-muted-foreground"
          }`}
          onClick={() => handleVote(false)}
          disabled={isPending}
        >
          <ThumbsDown className="w-3.5 h-3.5" />
          {voteSummary.not_interested}
        </Button>

        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ml-auto ${
            showComments ? "text-primary" : "text-muted-foreground"
          }`}
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          {comments.length}
        </Button>
      </div>

      {/* Comment thread */}
      {showComments && (
        <div className="mt-2 space-y-2">
          {comments.length > 0 && (
            <div className="space-y-2">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-2">
                  {comment.profile.avatar_url ? (
                    <img
                      src={comment.profile.avatar_url}
                      alt=""
                      className="w-5 h-5 rounded-full shrink-0 mt-0.5"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-muted shrink-0 mt-0.5 flex items-center justify-center text-[10px] font-body text-muted-foreground">
                      {(comment.profile.display_name ?? "?")[0]}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-semibold font-body text-foreground truncate">
                        {comment.profile.display_name ?? t("collaboration.unknown")}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-body shrink-0">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs font-body text-foreground/80 break-words">
                      {comment.content}
                    </p>
                  </div>
                  {comment.user_id === currentUserId && (
                    <Button
                      variant="ghost"
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => handleDeleteComment(comment.id)}
                      disabled={isPending}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* New comment input */}
          <div className="flex items-center gap-1.5">
            <Input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("collaboration.addComment")}
              className="h-7 text-xs font-body"
              disabled={isPending}
            />
            <Button
              variant="ghost"
              className="h-7 px-2 text-primary shrink-0"
              onClick={handleAddComment}
              disabled={isPending || !commentText.trim()}
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
