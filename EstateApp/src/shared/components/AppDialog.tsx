import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { create } from 'zustand';
import { CircleAlert, CircleCheck, CircleHelp, Info, LucideIcon, TriangleAlert } from 'lucide-react-native';
import PrimaryButton from './PrimaryButton';
import PressScale from './PressScale';
import { COLORS } from '../theme/colors';

export type DialogButton = {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};
export type DialogTone = 'success' | 'warning' | 'error' | 'confirm' | 'info';

type Dialog = { id: number; title: string; message?: string; buttons: DialogButton[]; tone: DialogTone };

const TONE: Record<DialogTone, { Icon: LucideIcon; box: string; color: string }> = {
  success: { Icon: CircleCheck, box: 'bg-emerald-50', color: COLORS.success },
  warning: { Icon: TriangleAlert, box: 'bg-amber-50', color: COLORS.warning },
  error: { Icon: CircleAlert, box: 'bg-red-50', color: COLORS.error },
  confirm: { Icon: CircleHelp, box: 'bg-secondary', color: COLORS.foreground },
  info: { Icon: Info, box: 'bg-secondary', color: COLORS.foreground },
};

const useDialogStore = create<{ queue: Dialog[] }>(() => ({ queue: [] }));
let nextId = 1;

const guessTone = (title: string, buttons: DialogButton[]): DialogTone => {
  if (buttons.some(b => b.style === 'destructive')) return 'warning';
  if (buttons.length > 1) return 'confirm';
  if (/không|lỗi|thất bại|chưa|hết hạn|sai/i.test(title)) return 'error';
  if (/^đã|thành công|xong/i.test(title)) return 'success';
  return 'info';
};

export const appAlert = (title: string, message?: string, buttons?: DialogButton[], options?: { tone?: DialogTone }) => {
  const list = buttons?.length ? buttons : [{ text: 'OK' }];
  useDialogStore.setState(s => ({
    queue: [...s.queue, { id: nextId++, title, message, buttons: list, tone: options?.tone ?? guessTone(title, list) }],
  }));
};

export const AppDialogHost = () => {
  const dialog = useDialogStore(s => s.queue[0]);
  if (!dialog) return null;

  const { Icon, box, color } = TONE[dialog.tone];
  const press = (b?: DialogButton) => {
    useDialogStore.setState(s => ({ queue: s.queue.filter(d => d.id !== dialog.id) }));
    b?.onPress?.();
  };
  const cancel = dialog.buttons.find(b => b.style === 'cancel');
  const actions = dialog.buttons.filter(b => b.style !== 'cancel');
  const dismiss = () => press(cancel ?? (dialog.buttons.length === 1 ? dialog.buttons[0] : undefined));

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={dismiss}>
      <View className="items-center justify-center flex-1 px-8 bg-black/40">
        <Pressable className="absolute inset-0" onPress={dismiss} />
        <View className="w-full items-center gap-3 px-6 pt-8 pb-5 bg-background rounded-[32px]">
          <View className={`items-center justify-center w-16 h-16 rounded-full ${box}`}>
            <Icon size={32} color={color} />
          </View>
          <Text className="mt-1 text-xl text-center text-foreground font-jakarta-bold">{dialog.title}</Text>
          {dialog.message ? (
            <Text className="text-sm leading-5 text-center text-muted-foreground font-jakarta">{dialog.message}</Text>
          ) : null}
          <View className="self-stretch gap-2 mt-3">
            {actions.map((b, i) =>
              b.style === 'destructive' ? (
                <PressScale
                  key={i}
                  onPress={() => press(b)}
                  className="items-center justify-center py-4 rounded-full bg-destructive"
                >
                  <Text className="text-lg text-white font-jakarta-medium">{b.text ?? 'OK'}</Text>
                </PressScale>
              ) : (
                <PrimaryButton
                  key={i}
                  title={b.text ?? 'OK'}
                  variant={i === 0 ? 'dark' : 'light'}
                  onPress={() => press(b)}
                />
              ),
            )}
            {cancel ? (
              <Pressable onPress={() => press(cancel)} hitSlop={6} className="items-center py-3 active:opacity-60">
                <Text className="text-sm text-destructive font-jakarta-semibold">{cancel.text ?? 'Hủy'}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};
