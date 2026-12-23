import * as React from "react";
import { cn, type FileUploadProps } from "@prism-system/ui-core";

export type { FileUploadProps };

export const FileUpload = React.forwardRef<HTMLInputElement, FileUploadProps>(function FileUpload(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn("maivand-harbor-ui", "maivand-harbor-file-upload", className)}
      {...props}
      aria-invalid={invalid ? true : props["aria-invalid"]}
      type="file"
    />
  );
});
FileUpload.displayName = "FileUpload";
