'use client';

import { openAsk } from '@after-you/api-client';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { useState } from 'react';

const DEMO_PLACE = '11111111-1111-4111-8111-111111111111';

export default function Page() {
  const [note, setNote] = useState('前に5人。電車まであと8分。');
  const ask = async () => {
    const { data, error } = await openAsk({ baseUrl: '/api/v1', body: { placeId: DEMO_PLACE, needed: 8 } });
    setNote(data ? data.shareUrl : (error?.message ?? 'つながりません'));
  };
  return (
    <main>
      <Text type="label">{note}</Text>
      <Button label="急いでいます" onClick={ask} />
    </main>
  );
}
