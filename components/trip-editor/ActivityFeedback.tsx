"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThumbsUp, ThumbsDown, MessageCircle, Send, Trash2 } from "lucide-react";
import type { ActivityVoteSummary, ActivityCommentWithProfile } from "@/lib/types/database";
import { useTranslation } from "@/lib/i18n/context";
import { useCurrentUser } from "@/lib/user-context";
import { useLocalStorage } from "@/hooks/use-local-storage";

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
  voteSummary: initialVoteSummary,
  comments: initialComments,
  currentUserId,
}: Props) {
  const { t } = useTranslation();
  const currentUserData = useCurrentUser();
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  const [showComments, setShowComments] = useLocalStorage<boolean>(
    `feedback_comments_${activityId}`,
    false
  );
  const [commentText, setCommentText, clearCommentText] = useLocalStorage<string>(
    `feedback_draft_${activityId}`,
    "",
    { expiry: TWENTY_FOUR_HOURS }
  );

  // Optimistic local state
  const [userVote, setUserVote] = useLocalStorage<boolean | null>(
    `feedback_vote_${activityId}`,
    initialVoteSummary.user_vote
  );
  const [interested, setInterested] = useState(initialVoteSummary.interested);
  const [notInterested, setNotInterested] = useState(initialVoteSummary.not_interested);
  const [localComments, setLocalComments] = useState(initialComments);

  const handleVote = (vote: boolean) => {
    // Optimistic update
    if (userVote === vote) {
      // Toggle off
      setUserVote(null);
      if (vote) setInterested((n) => n - 1);
      else setNotInterested((n) => n - 1);
    } else {
      // If switching from other vote, decrement old
      if (userVote === true) setInterested((n) => n - 1);
      if (userVote === false) setNotInterested((n) => n - 1);
      // Set new vote
      setUserVote(vote);
      if (vote) setInterested((n) => n + 1);
      else setNotInterested((n) => n + 1);
    }

    // Fire and forget
    fetch("/api/feedback/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityId, vote }),
    });
  };

  const handleAddComment = () => {
    const text = commentText.trim();
    if (!text) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticComment: ActivityCommentWithProfile = {
      id: tempId,
      activity_id: activityId,
      user_id: currentUserId,
      content: text,
      created_at: new Date().toISOString(),
      profile: {
        display_name: currentUserData?.display_name ?? null,
        avatar_url: currentUserData?.avatar_url ?? null,
      },
    };

    setLocalComments((prev) => [optimisticComment, ...prev]);
    clearCommentText();

    fetch("/api/feedback/comment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityId, content: text }),
    })
      .then((res) => res.json())
      .then((data) => {
        // Replace temp ID with real ID
        setLocalComments((prev) =>
          prev.map((c) => (c.id === tempId ? { ...c, id: data.id, created_at: data.created_at } : c))
        );
      });
  };

  const handleDeleteComment = (commentId: string) => {
    // Optimistic remove
    setLocalComments((prev) => prev.filter((c) => c.id !== commentId));

    fetch("/api/feedback/comment-delete", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  return (
    <div className="border-t border-border/50 px-5 py-2">
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ${
            userVote === true
              ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30"
              : "text-muted-foreground"
          }`}
          onClick={() => handleVote(true)}
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          {interested}
        </Button>

        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ${
            userVote === false
              ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30"
              : "text-muted-foreground"
          }`}
          onClick={() => handleVote(false)}
        >
          <ThumbsDown className="w-3.5 h-3.5" />
          {notInterested}
        </Button>

        <Button
          variant="ghost"
          className={`h-7 px-2 gap-1 text-xs font-body ml-auto ${
            showComments ? "text-primary" : "text-muted-foreground"
          }`}
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          {localComments.length}
        </Button>
      </div>

      {showComments && (
        <div className="mt-2 space-y-2">
          {localComments.length > 0 && (
            <div className="space-y-2">
              {localComments.map((comment) => (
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
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("collaboration.addComment")}
              className="h-7 text-xs font-body"
            />
            <Button
              variant="ghost"
              className="h-7 px-2 text-primary shrink-0"
              onClick={handleAddComment}
              disabled={!commentText.trim()}
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
