import { formatFileSize, isPlaylistVideo } from '../lib/file'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useSession } from '../auth/session'
import { api, errorMessage } from '../lib/api'
import type { StoredFile } from '../lib/file'
import { colors, space, type } from '../lib/theme'
import Button from './Button'
import { ListRow, ListSection } from './ListSection'
import Notice from './Notice'

export default function FilePicker({ onChoose, disabled, selectedIds = [] }: {
  onChoose: (file: StoredFile) => void; disabled: boolean; selectedIds?: readonly string[]
}) {
  const [offset, setOffset] = useState(0)
  const revision = useSession((state) => state.revision)
  const query = useQuery({ queryKey: ['files', revision, offset], queryFn: ({ signal }) => api.files(offset, signal) })
  return <>
    <Text style={styles.note}>Alege un videoclip pentru playlist.</Text>
    {query.isPending ? <ActivityIndicator accessibilityLabel="Se încarcă fișierele" /> : null}
    {query.isError ? <><Notice message={errorMessage(query.error)} fault /><Button label="Reîncearcă" onPress={() => void query.refetch()} /></> : null}
    <ListSection>{query.data?.files.map((file) => <ListRow key={file.id} label={file.originalName}
      detail={[formatFileSize(file.size), file.mimeType,
        selectedIds.includes(file.id) ? 'Deja în playlist' : ''].filter(Boolean).join(' · ')}
      disabled={disabled || !isPlaylistVideo(file)} onPress={() => onChoose(file)} />)}</ListSection>
    {query.data ? <Text style={styles.note}>{query.data.total ? `${query.data.total} fișiere · Pagina ${offset / 50 + 1}` : 'Nu există fișiere disponibile.'}</Text> : null}
    <View style={styles.row}><Button label="Pagina anterioară" disabled={disabled || !offset || query.isFetching} onPress={() => setOffset(offset - 50)} />
      <Button label="Pagina următoare" disabled={disabled || !query.data || offset + 50 >= query.data.total || query.isFetching} onPress={() => setOffset(offset + 50)} /></View>
  </>
}
const styles = StyleSheet.create({
  note: { ...type.meta, color: colors.inkMuted }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
})
