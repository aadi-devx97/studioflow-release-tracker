import type { Release } from '../types/release';

function offsetDaysISO(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeedReleases(): Release[] {
  const now = new Date().toISOString();

  return [
    {
      id: 'rel-sf-007',
      catalogCode: 'SF-007',
      title: 'Glass Harbor',
      medium: 'film',
      status: 'scheduled',
      lead: 'Mira Solis',
      targetDate: offsetDaysISO(3),
      channels: ['Vimeo', 'YouTube', 'Festival'],
      aiTools: ['Runway Gen-4', 'Kling 1.6', 'ElevenLabs', 'DaVinci Resolve'],
      deliverables: [
        { id: 'd-1', label: 'Narrative Lock', completed: true },
        { id: 'd-2', label: '4K Upscale & Grain Pass', completed: true },
        { id: 'd-3', label: 'Spatial Sound Mix', completed: true },
        { id: 'd-4', label: 'Festival Press Kit & Captions', completed: true },
      ],
      coverVariant: 0,
      notes:
        'Final Vimeo Staff Pick submission exported in ProRes 422 HQ. Premiere trailer scheduled for social rollout 24h prior.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-008',
      catalogCode: 'SF-008',
      title: 'Tape Ghosts (EP)',
      medium: 'music',
      status: 'mastering',
      lead: 'Kaelen Okafor',
      targetDate: offsetDaysISO(9),
      channels: ['Spotify', 'Apple Music', 'Social'],
      aiTools: ['Suno Studio', 'Udio Stems', 'Ableton Live'],
      deliverables: [
        { id: 'd-5', label: '4-Track Stem Separation', completed: true },
        { id: 'd-6', label: 'Analog Tape Master (-14 LUFS)', completed: true },
        { id: 'd-7', label: '3000px Editorial Sleeve Art', completed: true },
        { id: 'd-8', label: 'ISRC & Distro Metadata', completed: false },
      ],
      coverVariant: 1,
      notes:
        'Track 3 subtle hiss cleaned up in iZotope RX. Waiting on final distributor ISRC confirmation before scheduling.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-009',
      catalogCode: 'SF-009',
      title: 'Amber Signal',
      medium: 'music-video',
      status: 'in-production',
      lead: 'Taro Nishimura',
      targetDate: offsetDaysISO(-2),
      channels: ['YouTube', 'Social'],
      aiTools: ['Veo 3', 'ComfyUI', 'Premiere Pro'],
      deliverables: [
        { id: 'd-9', label: 'Audio Master Sync', completed: true },
        { id: 'd-10', label: 'Bridge Sequence Shot Gen', completed: true },
        { id: 'd-11', label: 'Film Halation & Color Grade', completed: false },
        { id: 'd-12', label: '16:9 & 9:16 Cutdowns', completed: false },
      ],
      coverVariant: 2,
      notes:
        'Bridge choreography shots needed two extra consistency passes; color grade locked for tomorrow afternoon.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-010',
      catalogCode: 'SF-010',
      title: 'Static Over Kyoto',
      medium: 'soundtrack',
      status: 'in-production',
      lead: 'Elena Vance',
      targetDate: offsetDaysISO(18),
      channels: ['Spotify', 'Apple Music', 'Vimeo'],
      aiTools: ['Udio', 'Soundraw', 'Logic Pro'],
      deliverables: [
        { id: 'd-13', label: 'Cue Sheet & Timecode Lock', completed: true },
        { id: 'd-14', label: 'Ambient Bed Variations', completed: true },
        { id: 'd-15', label: 'Dynamic Stem Balance', completed: false },
        { id: 'd-16', label: 'Liner Notes & Credits', completed: false },
      ],
      coverVariant: 3,
      notes:
        'Original 9-cue ambient score written for the Kyoto architectural residency short.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-011',
      catalogCode: 'SF-011',
      title: 'Chalk & Concrete',
      medium: 'film',
      status: 'concept',
      lead: 'Mira Solis',
      targetDate: offsetDaysISO(34),
      channels: ['Festival', 'Vimeo'],
      aiTools: ['Midjourney v7', 'Runway Gen-4', 'ElevenLabs'],
      deliverables: [
        { id: 'd-17', label: 'Treatment & Moodboard', completed: true },
        { id: 'd-18', label: 'Voiceover Script Draft', completed: false },
        { id: 'd-19', label: 'Character Keyframe Sheet', completed: false },
        { id: 'd-20', label: 'Animatic Assembly', completed: false },
      ],
      coverVariant: 4,
      notes:
        'Monochrome brutalist visual essay exploring memory and urban acoustics. Early styleframe tests look promising.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-005',
      catalogCode: 'SF-005',
      title: 'Sunlit Frequency',
      medium: 'music',
      status: 'released',
      lead: 'Kaelen Okafor',
      targetDate: offsetDaysISO(-11),
      channels: ['Spotify', 'Apple Music', 'YouTube'],
      aiTools: ['Suno Studio', 'Ableton Live'],
      deliverables: [
        { id: 'd-21', label: 'Arrangement & Stems', completed: true },
        { id: 'd-22', label: 'Loudness Master (-14 LUFS)', completed: true },
        { id: 'd-23', label: 'Cover Artwork (3000px)', completed: true },
        { id: 'd-24', label: 'DSP Metadata', completed: true },
      ],
      coverVariant: 5,
      notes:
        'Single landed on two editorial downtempo playlists in week one. Canvas loops performing strongly.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'rel-sf-004',
      catalogCode: 'SF-004',
      title: 'Paper Lanterns',
      medium: 'film',
      status: 'released',
      lead: 'Taro Nishimura',
      targetDate: offsetDaysISO(-28),
      channels: ['Vimeo', 'YouTube', 'Festival'],
      aiTools: ['Kling 1.6', 'Topaz Video AI', 'DaVinci Resolve'],
      deliverables: [
        { id: 'd-25', label: 'Narrative Lock', completed: true },
        { id: 'd-26', label: '4K Upscale & Denoise', completed: true },
        { id: 'd-27', label: 'Spatial Sound Mix', completed: true },
        { id: 'd-28', label: 'Festival Cut & Captions', completed: true },
      ],
      coverVariant: 0,
      notes:
        'Official selection at Lisbon AI Film Showcase. Full director breakdown published on studio journal.',
      createdAt: now,
      updatedAt: now,
    },
  ];
}
