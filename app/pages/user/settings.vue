<script lang="ts" setup>
import type { FetchError } from 'ofetch';
import Alert from '~/components/Alert.vue';
import Badge from '~/components/Badge.vue';
import Button from '~/components/Button.vue';
import ConfirmDialog from '~/components/ConfirmDialog.vue';
import EmailCodeForm from '~/components/user/EmailCodeForm.vue';
import SectionCard from '~/components/SectionCard.vue';
import CloseIcon from '~/assets/icons/close.svg';
import MailIcon from '~/assets/icons/mail.svg';
import type { ApiErrorResponse, ProfileDiscount } from '#shared/types';
import { addUserEmail, deleteUserEmail, requestEmailCode, saveUserName, useUserProfile } from '~/api/user';

definePageMeta({ middleware: ['auth'] });

const { t, locale } = useI18n();
const route = useRoute();
const { logOut, pending: loggingOut } = useLogOut();

usePageSeo({ title: t('title'), noindex: true });

const { data: settings } = await useUserProfile();

const primaryEmail = computed(() => settings.value?.emails.find((item) => item.primary)?.email ?? settings.value?.email ?? '');
const initial = computed(() => userInitial({ name: settings.value?.name, email: primaryEmail.value }));

const discountText = ({ title, percent_min: min, percent_max: max }: ProfileDiscount) =>
  t('discount', { title, percent: min === max ? min : `${min}–${max}` });

type Section = 'name' | 'emails';
const message = ref<{ section: Section; type: 'success' | 'error'; text: string } | null>(null);
const succeed = (section: Section, text: string) => {
  message.value = { section, type: 'success', text };
};
const fail = (section: Section, error: unknown) => {
  const data = (error as FetchError<ApiErrorResponse>).data;
  message.value = { section, type: 'error', text: Object.values(data?.errors ?? {})[0]?.[0] || data?.message || t('failed') };
};

const name = ref(settings.value?.name ?? '');
const saving = ref(false);
const saveName = async () => {
  if (saving.value) return;
  saving.value = true;
  try {
    settings.value = await saveUserName(locale.value, name.value.trim());
    succeed('name', t('saved'));
  } catch (error) {
    fail('name', error);
  } finally {
    saving.value = false;
  }
};

const queryString = (value: unknown) => (typeof value === 'string' ? value : '');
const linkEmail = queryString(route.query.addEmail);
const linkCode = queryString(route.query.code);
const adding = ref(!!(linkEmail && linkCode));
// the code of a letter's link must not stay in the address: history, a shared link, the counters
onMounted(() => {
  if (linkCode) navigateTo({ query: {} }, { replace: true });
});
const startAdding = () => {
  adding.value = true;
  message.value = null;
};
const sendEmailCode = (email: string, captcha: string) => requestEmailCode(locale.value, { email, captcha });
const verifyEmail = async (email: string, code: string) => {
  const added = await addUserEmail(locale.value, { email, code });
  if (settings.value) {
    const [first, ...rest] = settings.value.emails;
    settings.value = { ...settings.value, emails: first ? [first, added, ...rest] : [added] };
  }
  succeed('emails', t('emailAdded', { email: added.email }));
  adding.value = false;
  if (linkCode) await navigateTo({ query: {} }, { replace: true });
};

const removing = ref<{ id: number; email: string } | null>(null);
const removeEmail = async () => {
  const email = removing.value;
  removing.value = null;
  if (!email) return;
  try {
    await deleteUserEmail(locale.value, email.id);
    if (settings.value) {
      settings.value = { ...settings.value, emails: settings.value.emails.filter((item) => item.id !== email.id) };
    }
    succeed('emails', t('emailRemoved', { email: email.email }));
  } catch (error) {
    fail('emails', error);
  }
};

const confirmingLogout = ref(false);
const confirmLogout = async () => {
  confirmingLogout.value = false;
  await logOut();
};
</script>

<template>
  <PageHeading :title="t('title')" />
  <div v-if="settings" class="settings">
    <SectionCard :title="t('profile')" class="settings-profile">
      <div class="settings-identity">
        <div class="settings-avatar" aria-hidden="true">{{ initial }}</div>
        <p class="settings-greeting">{{ settings.name ? t('greetingName', { name: settings.name }) : t('greeting') }}</p>
        <p class="settings-primary" :title="primaryEmail">{{ primaryEmail }}</p>
      </div>

      <div v-if="settings.discounts.length" class="settings-discounts">
        <p class="settings-label">{{ t('discounts') }}</p>
        <ul class="settings-discountList">
          <li v-for="discount in settings.discounts" :key="discount.title">
            <Badge variant="success">{{ discountText(discount) }}</Badge>
          </li>
        </ul>
      </div>

      <Button
        class="settings-logout"
        :label="t('logout')"
        variant="secondary"
        :outlined="true"
        :isLoading="loggingOut"
        :disabled="loggingOut"
        @click="confirmingLogout = true"
      />
    </SectionCard>

    <div class="settings-main">
      <SectionCard :title="t('data')">
        <form class="settings-nameForm" novalidate @submit.prevent="saveName">
          <Input id="settings-name" v-model="name" :label="t('name')" autocomplete="given-name" />
          <Button
            type="submit"
            :label="t('save')"
            variant="primary"
            :outlined="false"
            :isLoading="saving"
            :disabled="saving || name.trim() === settings.name"
          />
        </form>
        <Alert v-if="message?.section === 'name'" :variant="message.type" class="settings-message">{{ message.text }}</Alert>
      </SectionCard>

      <SectionCard :title="t('emails')">
        <ul class="settings-emails">
          <li v-for="item in settings.emails" :key="item.id ?? 0" class="settings-email">
            <span class="settings-emailIcon" aria-hidden="true"><MailIcon /></span>
            <span class="settings-emailText">
              <span class="settings-emailAddress">{{ item.email.split('@')[0] }}<wbr>@{{ item.email.split('@').slice(1).join('@') }}</span>
              <Badge v-if="item.id === null" class="settings-primaryBadge">{{ t('primary') }}</Badge>
            </span>
            <button
              v-if="item.id !== null"
              type="button"
              class="settings-remove"
              :aria-label="t('removeEmail', { email: item.email })"
              :title="t('removeEmail', { email: item.email })"
              @click="removing = { id: item.id, email: item.email }"
            >
              <CloseIcon aria-hidden="true" />
            </button>
          </li>
        </ul>
        <Alert v-if="message?.section === 'emails'" :variant="message.type" class="settings-message">{{ message.text }}</Alert>
        <div v-if="adding" class="settings-add">
          <EmailCodeForm
            :send="sendEmailCode"
            :verify="verifyEmail"
            :hint="t('addEmailHint')"
            :sendLabel="t('addEmail')"
            :verifyLabel="t('confirmCode')"
            :cancelLabel="t('cancel')"
            :initialEmail="linkEmail"
            :initialCode="linkCode"
            @cancel="adding = false"
          />
        </div>
        <Button
          v-else
          class="settings-addButton"
          :label="t('addEmail')"
          variant="secondary"
          :outlined="true"
          @click="startAdding"
        />
      </SectionCard>
    </div>

    <ConfirmDialog
      :visible="!!removing"
      :message="t('removeConfirm', { email: removing?.email ?? '' })"
      :confirmLabel="t('remove')"
      @confirm="removeEmail"
      @cancel="removing = null"
    />
    <ConfirmDialog
      :visible="confirmingLogout"
      :message="t('logoutConfirm')"
      :confirmLabel="t('logoutShort')"
      @confirm="confirmLogout"
      @cancel="confirmingLogout = false"
    />
  </div>
</template>

<style scoped>
.settings {
  margin-top: -40px;
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  align-items: start;
  gap: 24px;
}

.settings-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.settings > .settings-profile {
  padding-right: 24px;
  padding-left: 24px;
  text-align: center;
}

/* a fieldset does not lay out as a flex container in every browser */
.settings-profile > :not(legend) {
  margin-left: auto;
  margin-right: auto;
}

.settings-identity {
  width: 100%;
}

.settings-avatar {
  margin: 12px auto 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  border: 3px solid var(--primary-color);
  border-radius: 50%;
  font-size: 30px;
  font-weight: 700;
  line-height: 1;
  color: var(--site-text-color);
}

.settings-greeting {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: var(--heading-color);
}

.settings-primary {
  max-width: 100%;
  margin: 4px 0 0;
  overflow: hidden;
  font-size: 14px;
  color: var(--text-secondary-color);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.settings-discounts {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--card-border-color);
}

.settings-label {
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--text-secondary-color);
}

.settings-discountList {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.settings-profile > .settings-logout {
  display: flex;
  width: 100%;
  margin-top: 28px;
}

.settings-nameForm {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

.settings-nameForm > :deep(.input-wrapper) {
  width: 100%;
  max-width: 420px;
}

.settings-message {
  margin-top: 16px;
}

.settings-emails {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.settings-email {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 8px 0;
}

.settings-email + .settings-email {
  border-top: 1px solid var(--card-border-color);
}

.settings-emailIcon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--gray-color);
  color: var(--site-muted-color);
}

.settings-emailIcon svg {
  width: 16px;
  height: 16px;
}

.settings-emailIcon svg path {
  fill: currentColor;
}

.settings-emailText {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  min-width: 0;
}

.settings-emailAddress {
  min-width: 0;
  overflow-wrap: break-word;
  color: var(--heading-color);
}

.settings-primaryBadge {
  flex-shrink: 0;
  margin-left: auto;
}

@media (max-width: 600px) {
  .settings-primaryBadge {
    margin-left: 0;
  }
}

.settings-remove {
  display: flex;
  flex-shrink: 0;
  padding: 10px;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--site-muted-color);
  cursor: pointer;
  transition:
    color 0.2s linear,
    background 0.2s linear;
}

.settings-remove:hover,
.settings-remove:focus-visible {
  color: var(--danger-color);
  background: var(--gray-color);
}

.settings-remove svg {
  width: 14px;
  height: 14px;
}

.settings-add {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--card-border-color);
}

.settings-addButton {
  margin-top: 20px;
}

@media (max-width: 900px) {
  .settings {
    grid-template-columns: minmax(0, 1fr);
  }

  .settings > .settings-profile {
    padding-bottom: 20px;
    text-align: left;
  }

  .settings-identity {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: 16px;
    margin-top: 8px;
  }

  .settings-avatar {
    grid-row: span 2;
    width: 52px;
    height: 52px;
    margin: 0;
    border-width: 2px;
    font-size: 22px;
  }

  .settings-greeting {
    align-self: end;
    font-size: 18px;
  }

  .settings-primary {
    align-self: start;
    margin-top: 2px;
  }

  .settings-discountList {
    align-items: flex-start;
  }

  .settings-profile > .settings-logout {
    margin-top: 16px;
  }
}

@media (max-width: 767px) {
  .settings {
    margin-top: 0;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Настройки",
    "profile": "Профиль",
    "greeting": "Здравствуйте!",
    "greetingName": "Здравствуйте, {name}!",
    "discounts": "Ваши скидки",
    "discount": "{title}: {percent}%",
    "data": "Данные",
    "name": "Ваше имя",
    "save": "Сохранить",
    "saved": "Настройки сохранены",
    "emails": "Связанные адреса электронной почты",
    "primary": "Основной",
    "removeEmail": "Удалить {email}",
    "removeConfirm": "Удалить {email} из кабинета?",
    "remove": "Удалить",
    "emailRemoved": "{email} удалён из кабинета",
    "addEmail": "Добавить email",
    "addEmailHint": "Пришлём на адрес код подтверждения.",
    "confirmCode": "Подтвердить",
    "cancel": "Отмена",
    "emailAdded": "{email} добавлен в кабинет",
    "logout": "Выйти из кабинета",
    "logoutShort": "Выйти",
    "logoutConfirm": "Вы действительно хотите выйти из кабинета?",
    "failed": "Не получилось. Попробуйте ещё раз немного позже."
  },
  "en": {
    "title": "Settings",
    "profile": "Profile",
    "greeting": "Hello!",
    "greetingName": "Hello, {name}!",
    "discounts": "Your discounts",
    "discount": "{title}: {percent}%",
    "data": "Data",
    "name": "Your name",
    "save": "Save",
    "saved": "The settings have been saved",
    "emails": "Linked email addresses",
    "primary": "Primary",
    "removeEmail": "Remove {email}",
    "removeConfirm": "Remove {email} from the account?",
    "remove": "Remove",
    "emailRemoved": "{email} has been removed from the account",
    "addEmail": "Add email",
    "addEmailHint": "We will send a confirmation code to the address.",
    "confirmCode": "Confirm",
    "cancel": "Cancel",
    "emailAdded": "{email} has been added to the account",
    "logout": "Log out",
    "logoutShort": "Log out",
    "logoutConfirm": "Do you really want to log out?",
    "failed": "Something went wrong. Please try again a little later."
  }
}
</i18n>
