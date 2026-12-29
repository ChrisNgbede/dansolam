import React from 'react';

/** The store's replies, shown indented under a customer's review. */
export default function ReviewReplies({ replies }) {
  if (!Array.isArray(replies) || replies.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 mt-1 pl-4 border-l-2 border-[#EADBEE] dark:border-white/15">
      {replies.map((reply, i) => (
        <div key={i}>
          <span className="text-xs font-semibold text-[#221B2B] dark:text-[#F3EFF6]">Reply from {reply.author}</span>
          {reply.created_at && (
            <span className="text-[11px] text-gray-500 dark:text-[#C9BED4] ml-2">
              {new Date(reply.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          )}
          <p className="text-xs text-gray-600 dark:text-[#C9BED4] leading-relaxed whitespace-pre-line mt-0.5">{reply.body}</p>
        </div>
      ))}
    </div>
  );
}
