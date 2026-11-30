import MediaReaderModal, { type ReaderMedia } from '@/components/public/MediaReaderModal';
import type { CvFile } from '@/types';

interface CvReaderModalProps {
  open: boolean;
  cv: CvFile | null;
  onOpenChange: (open: boolean) => void;
}

/** Utilise exactement la lectrice des médias pour afficher le CV (toujours un PDF). */
export default function CvReaderModal({ open, cv, onOpenChange }: CvReaderModalProps) {
  const media: ReaderMedia | null = cv
    ? {
        id: cv.id,
        filename: `CV${cv.version ? ` ${cv.version}` : ''}.pdf`,
        path: cv.file_path,
        url: cv.url,
        mime_type: 'application/pdf',
        type: 'pdf',
        created_at: cv.created_at,
      }
    : null;

  return (
    <MediaReaderModal
      open={open}
      media={media}
      onOpenChange={onOpenChange}
    />
  );
}
