use serde::{Deserialize, Serialize};

pub const DEFAULT_CHECK_INTERVAL_MINUTES: u32 = 1;
pub const DEFAULT_WEEKLY_CAP_PERCENT: f64 = 95.0;
pub const DEFAULT_DAILY_HARD_CAP_PERCENT: f64 = 25.0;
pub const DEFAULT_CUSTOM_TARGET_DAYS: u8 = 7;
pub const DEFAULT_CUSTOM_WEIGHTS: [f64; 7] = [1.0, 1.0, 1.0, 1.0, 1.0, 0.5, 0.5];

pub const WEIGHTS_7D: [f64; 7] = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];
pub const WEIGHTS_6D: [f64; 7] = [1.0, 1.0, 1.0, 1.0, 1.0, 0.5, 0.5];
pub const WEIGHTS_5D: [f64; 7] = [1.0, 1.0, 1.0, 1.0, 1.0, 0.3, 0.3];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub enum PacingMode {
    #[serde(rename = "5d")]
    FiveDay,
    #[default]
    #[serde(rename = "6d")]
    SixDay,
    #[serde(rename = "7d")]
    SevenDay,
    #[serde(rename = "custom")]
    Custom,
}

impl PacingMode {
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::FiveDay => "5d",
            Self::SixDay => "6d",
            Self::SevenDay => "7d",
            Self::Custom => "custom",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PacerConfig {
    #[serde(default = "default_enabled")]
    pub enabled: bool,
    #[serde(default)]
    pub mode: PacingMode,
    #[serde(default = "default_check_interval_minutes")]
    pub check_interval_minutes: u32,
    #[serde(default = "default_weekly_cap_percent")]
    pub weekly_cap_percent: f64,
    #[serde(default = "default_daily_hard_cap_percent")]
    pub daily_hard_cap_percent: f64,
    #[serde(default = "default_custom_target_days")]
    pub custom_target_days: u8,
    #[serde(default = "default_custom_weights")]
    pub custom_weights: [f64; 7],
}

impl Default for PacerConfig {
    fn default() -> Self {
        Self {
            enabled: default_enabled(),
            mode: PacingMode::default(),
            check_interval_minutes: default_check_interval_minutes(),
            weekly_cap_percent: default_weekly_cap_percent(),
            daily_hard_cap_percent: default_daily_hard_cap_percent(),
            custom_target_days: default_custom_target_days(),
            custom_weights: default_custom_weights(),
        }
    }
}

impl PacerConfig {
    /// 从宿主握手配置解析基础配置；缺失字段沿用默认值。
    ///
    /// # Errors
    /// 配置结构或数值范围无效时返回错误说明。
    pub fn from_handshake_value(value: &serde_json::Value) -> Result<Self, String> {
        let config: Self = if value.is_null() {
            Self::default()
        } else {
            serde_json::from_value(value.clone())
                .map_err(|err| format!("配置反序列化失败: {err}"))?
        };
        config.validate()?;
        Ok(config)
    }

    /// 校验配置边界，避免无效权重或极端参数破坏平滑逻辑。
    ///
    /// # Errors
    /// 任一字段越界或为 NaN/无穷时返回中文错误信息。
    pub fn validate(&self) -> Result<(), String> {
        if !(1..=60).contains(&self.check_interval_minutes) {
            return Err("巡检间隔必须在 1 到 60 分钟之间".to_owned());
        }
        if !self.weekly_cap_percent.is_finite()
            || !(10.0..=100.0).contains(&self.weekly_cap_percent)
        {
            return Err("周目标上限必须在 10% 到 100% 之间".to_owned());
        }
        if !self.daily_hard_cap_percent.is_finite()
            || !(1.0..=100.0).contains(&self.daily_hard_cap_percent)
        {
            return Err("单日硬顶必须在 1% 到 100% 之间".to_owned());
        }
        if !(1..=7).contains(&self.custom_target_days) {
            return Err("自定义模式目标天数必须在 1 到 7 天之间".to_owned());
        }
        let mut has_positive = false;
        for (idx, weight) in self.custom_weights.iter().enumerate() {
            if !weight.is_finite() || !(0.0..=10.0).contains(weight) {
                return Err(format!("自定义权重第 {} 项必须在 0 到 10 之间", idx + 1));
            }
            if *weight > 0.0 {
                has_positive = true;
            }
        }
        if self.mode == PacingMode::Custom && !has_positive {
            return Err("自定义模式下周一至周日至少需要有一天的权重大于 0".to_owned());
        }
        Ok(())
    }

    /// 返回当前生效的周一至周日（索引 0..=6）权重数组。
    #[must_use]
    pub const fn effective_weights(&self) -> [f64; 7] {
        match self.mode {
            PacingMode::FiveDay => WEIGHTS_5D,
            PacingMode::SixDay => WEIGHTS_6D,
            PacingMode::SevenDay => WEIGHTS_7D,
            PacingMode::Custom => self.custom_weights,
        }
    }

    /// 返回当前生效的目标消耗天数（1..=7）。
    #[must_use]
    pub const fn effective_target_days(&self) -> u8 {
        match self.mode {
            PacingMode::FiveDay => 5,
            PacingMode::SixDay => 6,
            PacingMode::SevenDay => 7,
            PacingMode::Custom => self.custom_target_days,
        }
    }

    #[must_use]
    pub const fn check_interval_ms(&self) -> i64 {
        (self.check_interval_minutes as i64) * 60_000
    }
}

const fn default_enabled() -> bool {
    true
}

const fn default_check_interval_minutes() -> u32 {
    DEFAULT_CHECK_INTERVAL_MINUTES
}

const fn default_weekly_cap_percent() -> f64 {
    DEFAULT_WEEKLY_CAP_PERCENT
}

const fn default_daily_hard_cap_percent() -> f64 {
    DEFAULT_DAILY_HARD_CAP_PERCENT
}

const fn default_custom_target_days() -> u8 {
    DEFAULT_CUSTOM_TARGET_DAYS
}

const fn default_custom_weights() -> [f64; 7] {
    DEFAULT_CUSTOM_WEIGHTS
}
